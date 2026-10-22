import {
  BadRequestException,
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { Environment } from '../config/environment';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { authUserInclude } from './auth-user';
import { ClientContext } from './auth-request';
import { AuthTokenService } from './auth-token.service';
import {
  OtpDestinationType,
  OtpPurpose,
  RequestOtpDto,
  VerifyOtpLoginDto,
  VerifyOtpSignupDto,
} from './dto/otp-auth.dto';
import { OtpEmailService } from './otp-email.service';
import { PasswordService } from './password.service';

@Injectable()
export class OtpAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: AuthTokenService,
    private readonly passwords: PasswordService,
    private readonly audit: AuditService,
    private readonly email: OtpEmailService,
    private readonly config: ConfigService<Environment, true>,
  ) {}

  /**
   * Validates if request originates within Nepal / Pokhara region
   */
  validateNepalRegion(context: ClientContext, lat?: number, lng?: number) {
    const ip = context.ipAddress || '';
    const isLocalhost =
      ip === '127.0.0.1' ||
      ip === '::1' ||
      ip.startsWith('192.168.') ||
      ip.startsWith('10.') ||
      ip.startsWith('172.');

    let inPokhara = true;
    let inNepal = true;

    if (lat !== undefined && lng !== undefined) {
      // Nepal bounding box: Lat 26.3 - 30.5, Lng 80.0 - 88.2
      inNepal = lat >= 26.0 && lat <= 31.0 && lng >= 80.0 && lng <= 89.0;
      // Pokhara region approx: Lat 28.0 - 28.4, Lng 83.7 - 84.3
      inPokhara = lat >= 27.9 && lat <= 28.5 && lng >= 83.6 && lng <= 84.4;
    }

    return {
      isVerifiedLocation: inNepal || isLocalhost,
      isPokharaRegion: inPokhara || isLocalhost,
      country: 'Nepal',
      city: 'Pokhara',
      province: 'Gandaki Province',
      timezone: 'Asia/Kathmandu (NPT +05:45)',
      coordinates: { lat: lat ?? 28.2096, lng: lng ?? 83.9856 },
    };
  }

  normalizeDestination(dest: string): string {
    return dest.trim().toLowerCase();
  }

  private hashCode(code: string): Buffer {
    return createHmac(
      'sha256',
      this.config.get('AUTH_ACCESS_SECRET', { infer: true }),
    )
      .update(code)
      .digest();
  }

  private async consumeOtp(
    purpose: OtpPurpose,
    destination: string,
    code: string,
  ): Promise<void> {
    const record = await this.prisma.authOtp.findUnique({
      where: { purpose_destination: { purpose, destination } },
    });
    if (!record || record.expiresAt.getTime() <= Date.now()) {
      if (record) await this.prisma.authOtp.delete({ where: { id: record.id } });
      throw new UnauthorizedException(
        'Verification code has expired or is invalid. Please request a new code.',
      );
    }

    const submittedHash = this.hashCode(code);
    const savedHash = Buffer.from(record.codeHash, 'hex');
    const isValid =
      savedHash.length === submittedHash.length &&
      timingSafeEqual(savedHash, submittedHash);

    if (!isValid) {
      const attempt = await this.prisma.authOtp.updateMany({
        where: { id: record.id, attempts: { lt: 3 } },
        data: { attempts: { increment: 1 } },
      });
      if (record.attempts >= 2 || attempt.count === 0) {
        await this.prisma.authOtp.deleteMany({ where: { id: record.id } });
        throw new UnauthorizedException(
          'Too many incorrect attempts. Please request a new code.',
        );
      }
      throw new UnauthorizedException(
        `Incorrect verification code. ${2 - record.attempts} attempts remaining.`,
      );
    }

    const consumed = await this.prisma.authOtp.deleteMany({
      where: {
        id: record.id,
        codeHash: record.codeHash,
        expiresAt: { gt: new Date() },
      },
    });
    if (consumed.count !== 1) {
      throw new UnauthorizedException(
        'Verification code has expired or is invalid. Please request a new code.',
      );
    }
  }

  async requestOtp(input: RequestOtpDto, context: ClientContext) {
    if (input.type !== OtpDestinationType.EMAIL) {
      throw new BadRequestException(
        'Phone verification is not available. Use an email address.',
      );
    }
    const destination = this.normalizeDestination(input.destination);
    const now = Date.now();

    await this.prisma.authOtp.deleteMany({
      where: { expiresAt: { lte: new Date(now) } },
    });
    const existing = await this.prisma.authOtp.findUnique({
      where: {
        purpose_destination: { purpose: input.purpose, destination },
      },
    });
    if (existing && now - existing.requestedAt.getTime() < 60_000) {
      const waitSec = Math.ceil(
        (60_000 - (now - existing.requestedAt.getTime())) / 1000,
      );
      throw new BadRequestException(
        `Please wait ${waitSec}s before requesting a new verification code.`,
      );
    }

    if (input.purpose === OtpPurpose.LOGIN) {
      const user = await this.prisma.user.findUnique({
        where: { email: destination },
      });
      if (!user || !user.isActive) {
        throw new UnauthorizedException(
          'No active account found with this email. Please sign up or contact administration.',
        );
      }
    } else if (input.purpose === OtpPurpose.SIGNUP) {
      const user = await this.prisma.user.findUnique({
        where: { email: destination },
      });
      if (user) {
        throw new ConflictException(
          'An account with this email already exists. Please sign in.',
        );
      }
    }

    const code = randomInt(100000, 999999).toString();
    const expiresAt = new Date(now + 5 * 60_000);
    const emailed = await this.email.sendVerificationCode(
      destination,
      code,
      input.purpose,
    );
    await this.prisma.authOtp.upsert({
      where: {
        purpose_destination: { purpose: input.purpose, destination },
      },
      create: {
        destination,
        purpose: input.purpose,
        codeHash: this.hashCode(code).toString('hex'),
        expiresAt,
        requestedAt: new Date(now),
      },
      update: {
        codeHash: this.hashCode(code).toString('hex'),
        expiresAt,
        requestedAt: new Date(now),
        attempts: 0,
      },
    });

    const location = this.validateNepalRegion(context, input.latitude, input.longitude);

    await this.audit.record({
      action: 'identity.otp_requested',
      entityType: 'User',
      ipAddress: context.ipAddress,
      metadata: {
        destination,
        type: input.type,
        purpose: input.purpose,
        location,
      },
    });

    return {
      success: true,
      destination,
      type: input.type,
      purpose: input.purpose,
      expiresInSeconds: 300,
      location,
      message: emailed
        ? `Verification code sent to ${destination}. Valid for 5 minutes.`
        : 'Development-only code generated. Valid for 5 minutes.',
      ...(emailed ? {} : { debugCode: code }),
    };
  }

  /**
   * Verifies OTP and signs in user
   */
  async verifyOtpAndLogin(input: VerifyOtpLoginDto, context: ClientContext) {
    const destination = this.normalizeDestination(input.destination);
    await this.consumeOtp(OtpPurpose.LOGIN, destination, input.otp.trim());
    const user = await this.prisma.user.findUnique({
      where: { email: destination },
      include: authUserInclude,
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Active account not found for this identifier.');
    }

    const auth = await this.tokens.issue(user, context);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await this.audit.record({
      action: 'identity.login_succeeded_otp',
      entityType: 'User',
      entityId: user.id,
      userId: user.id,
      ipAddress: context.ipAddress,
      metadata: {
        destination,
        location: this.validateNepalRegion(context, input.latitude, input.longitude),
      },
    });

    return auth;
  }

  /**
   * Verifies OTP and registers a new secure user
   */
  async verifyOtpAndSignup(input: VerifyOtpSignupDto, context: ClientContext) {
    const destination = this.normalizeDestination(input.email);
    await this.consumeOtp(OtpPurpose.SIGNUP, destination, input.otp.trim());

    const existing = await this.prisma.user.findUnique({
      where: { email: destination },
    });
    if (existing) {
      throw new ConflictException('An account already exists for this email address.');
    }

    const passwordHash = await this.passwords.hash(input.password);

    const role = await this.prisma.role.findUnique({
      where: { name: 'Engineer' },
    });
    if (!role) {
      throw new ServiceUnavailableException(
        'Account registration is not configured. Please contact the administrator.',
      );
    }

    // Find Pokhara branch if exists, or first branch
    const branch =
      (await this.prisma.branch.findFirst({
        where: { city: { contains: 'Pokhara', mode: 'insensitive' } },
      })) || (await this.prisma.branch.findFirst());

    const created = await this.prisma.user.create({
      data: {
        email: destination,
        fullName: input.fullName.trim(),
        passwordHash,
        branchId: branch?.id,
        roles: { create: [{ roleId: role.id }] },
      },
      include: authUserInclude,
    });

    const auth = await this.tokens.issue(created, context);

    await this.audit.record({
      action: 'identity.signup_succeeded_otp',
      entityType: 'User',
      entityId: created.id,
      userId: created.id,
      ipAddress: context.ipAddress,
      metadata: {
        location: this.validateNepalRegion(context, input.latitude, input.longitude),
      },
    });

    return auth;
  }
}
