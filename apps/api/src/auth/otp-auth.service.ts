import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { Environment } from '../config/environment';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { SUPER_ADMIN_EMAIL } from './auth.constants';
import { authUserInclude } from './auth-user';
import { ClientContext } from './auth-request';
import { AuthTokenService } from './auth-token.service';
import {
  OtpDestinationType,
  OtpPurpose,
  RequestOtpDto,
  VerifyOtpDto,
  VerifyOtpLoginDto,
} from './dto/otp-auth.dto';
import { OtpEmailService } from './otp-email.service';
import { PasswordResetService } from './password-reset.service';

@Injectable()
export class OtpAuthService {
  private readonly logger = new Logger(OtpAuthService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: AuthTokenService,
    private readonly audit: AuditService,
    private readonly email: OtpEmailService,
    private readonly config: ConfigService<Environment, true>,
    private readonly passwordResets: PasswordResetService,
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
    const isPasswordReset = input.purpose === OtpPurpose.PASSWORD_RESET;
    const isSignup = input.purpose === OtpPurpose.SIGNUP;
    const genericOtpResponse = () => ({
      success: true,
      destination,
      type: input.type,
      purpose: input.purpose,
      expiresInSeconds: 300,
      message: isPasswordReset
        ? 'If an active account matches this email, check its inbox for a password reset code. The code is valid for 5 minutes.'
        : 'If an active account matches this email, check its inbox for a sign-in code. The code is valid for 5 minutes.',
    });

    await this.prisma.authOtp.deleteMany({
      where: { expiresAt: { lte: new Date(now) } },
    });
    const existing = await this.prisma.authOtp.findUnique({
      where: {
        purpose_destination: { purpose: input.purpose, destination },
      },
    });
    if (existing && now - existing.requestedAt.getTime() < 60_000) {
      if (input.purpose === OtpPurpose.LOGIN || isPasswordReset) {
        return genericOtpResponse();
      }
      if (isSignup) return this.signupResponse(input);

      const waitSec = Math.ceil(
        (60_000 - (now - existing.requestedAt.getTime())) / 1000,
      );
      throw new BadRequestException(
        'Please wait ' +
          waitSec +
          's before requesting a new verification code.',
      );
    }

    if (input.purpose === OtpPurpose.LOGIN) {
      const user = await this.prisma.user.findUnique({
        where: { email: destination },
        select: {
          id: true,
          isActive: true,
          accountStatus: true,
          roles: { select: { role: { select: { name: true } } } },
        },
      });
      if (
        !user?.isActive ||
        user.accountStatus !== 'APPROVED' ||
        destination !== SUPER_ADMIN_EMAIL ||
        !user.roles.some(({ role }) => role.name === 'Super Admin')
      ) {
        throw new UnauthorizedException(
          'Email-code sign-in is reserved for Super Admin accounts.',
        );
      }
    }

    if (isSignup) {
      const existingUser = await this.prisma.user.findUnique({
        where: { email: destination },
        select: { id: true },
      });
      if (existingUser || destination === SUPER_ADMIN_EMAIL) {
        return this.signupResponse(input);
      }
    }

    if (isPasswordReset) {
      const user = await this.prisma.user.findUnique({
        where: { email: destination },
        select: { id: true, isActive: true, accountStatus: true },
      });
      if (
        !user?.isActive ||
        user.accountStatus !== 'APPROVED' ||
        destination === SUPER_ADMIN_EMAIL
      ) {
        return genericOtpResponse();
      }
    }

    const code = randomInt(100000, 999999).toString();
    const expiresAt = new Date(now + 5 * 60_000);
    let emailed: boolean;
    if (isPasswordReset) {
      try {
        emailed = await this.email.sendPasswordResetCode(destination, code);
      } catch {
        this.logger.warn('Password reset email delivery failed');
        return genericOtpResponse();
      }
    } else if (isSignup) {
      emailed = await this.email.sendSignupVerificationCode(destination, code);
    } else {
      emailed = await this.email.sendVerificationCode(destination, code);
    }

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

    if (isPasswordReset) {
      return {
        ...genericOtpResponse(),
        ...(!emailed ? { debugCode: code } : {}),
      };
    }

    if (isSignup) {
      return {
        ...this.signupResponse(input),
        ...(!emailed ? { debugCode: code } : {}),
      };
    }

    return {
      success: true,
      destination,
      type: input.type,
      purpose: input.purpose,
      expiresInSeconds: 300,
      message: emailed
        ? 'If an active account matches this email, check its inbox for a verification code. The code is valid for 5 minutes.'
        : 'Development-only code generated. Valid for 5 minutes.',
      ...(emailed ? {} : { debugCode: code }),
    };
  }

  async consumeSignupOtp(destination: string, code: string): Promise<void> {
    await this.consumeOtp(
      OtpPurpose.SIGNUP,
      this.normalizeDestination(destination),
      code.trim(),
    );
  }

  private signupResponse(input: RequestOtpDto) {
    return {
      success: true,
      destination: this.normalizeDestination(input.destination),
      type: input.type,
      purpose: input.purpose,
      expiresInSeconds: 300,
      message:
        'If this email can be registered, a verification code has been sent. The code expires in 5 minutes.',
    };
  }

  async verifyOtpForPasswordReset(input: VerifyOtpDto, context: ClientContext) {
    const destination = this.normalizeDestination(input.destination);
    await this.consumeOtp(
      OtpPurpose.PASSWORD_RESET,
      destination,
      input.otp.trim(),
    );

    const user = await this.prisma.user.findUnique({
      where: { email: destination },
      select: { id: true, isActive: true, accountStatus: true },
    });
    if (
      !user?.isActive ||
      user.accountStatus !== 'APPROVED' ||
      destination === SUPER_ADMIN_EMAIL
    ) {
      throw new UnauthorizedException(
        'Verification code is invalid or expired. Please request a new one.',
      );
    }

    return this.passwordResets.createFromVerifiedEmail(
      user.id,
      context.ipAddress,
    );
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

    if (
      !user ||
      !user.isActive ||
      user.accountStatus !== 'APPROVED' ||
      user.email !== SUPER_ADMIN_EMAIL ||
      !user.roles.some(({ role }) => role.name === 'Super Admin')
    ) {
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
