import {
  BadRequestException,
  Injectable,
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
} from './dto/otp-auth.dto';
import { OtpEmailService } from './otp-email.service';

@Injectable()
export class OtpAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: AuthTokenService,
    private readonly audit: AuditService,
    private readonly email: OtpEmailService,
    private readonly config: ConfigService<Environment, true>,
  ) {}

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
      if (record)
        await this.prisma.authOtp.delete({ where: { id: record.id } });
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
          'No active account found with this email. Ask your BEOS administrator for an invitation.',
        );
      }
    }

    const code = randomInt(100000, 999999).toString();
    const expiresAt = new Date(now + 5 * 60_000);
    const emailed = await this.email.sendVerificationCode(destination, code);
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

    await this.audit.record({
      action: 'identity.otp_requested',
      entityType: 'User',
      ipAddress: context.ipAddress,
      metadata: {
        destination,
        type: input.type,
        purpose: input.purpose,
      },
    });

    return {
      success: true,
      destination,
      type: input.type,
      purpose: input.purpose,
      expiresInSeconds: 300,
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
      throw new UnauthorizedException(
        'Active account not found for this identifier.',
      );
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
      metadata: { destination },
    });

    return auth;
  }
}
