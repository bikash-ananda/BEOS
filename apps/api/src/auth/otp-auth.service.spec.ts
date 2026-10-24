import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createHmac } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthTokenService } from './auth-token.service';
import { ClientContext } from './auth-request';
import {
  OtpDestinationType,
  OtpPurpose,
  RequestOtpDto,
  VerifyOtpDto,
} from './dto/otp-auth.dto';
import { OtpEmailService } from './otp-email.service';
import { OtpAuthService } from './otp-auth.service';
import { PasswordResetService } from './password-reset.service';

const destination = 'admin@example.test';
const codeSecret = 'test-only-code-secret';
const context: ClientContext = { ipAddress: '127.0.0.1' };

describe('OtpAuthService password reset', () => {
  let service: OtpAuthService;
  let sentCode: string | undefined;
  let prisma: {
    authOtp: {
      deleteMany: jest.Mock;
      findUnique: jest.Mock;
      upsert: jest.Mock;
    };
    user: { findUnique: jest.Mock };
  };
  let email: {
    sendPasswordResetCode: jest.Mock;
    sendVerificationCode: jest.Mock;
  };
  let passwordResets: { createFromVerifiedEmail: jest.Mock };

  beforeEach(async () => {
    sentCode = undefined;
    prisma = {
      authOtp: {
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({}),
      },
      user: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: 'active-user', isActive: true }),
      },
    };
    email = {
      sendPasswordResetCode: jest.fn((_email: string, code: string) => {
        sentCode = code;
        return Promise.resolve(true);
      }),
      sendVerificationCode: jest.fn().mockResolvedValue(true),
    };
    passwordResets = {
      createFromVerifiedEmail: jest.fn().mockResolvedValue({
        id: 'reset-id',
        expiresAt: new Date(Date.now() + 60_000),
        token: 'opaque-reset-token',
      }),
    };

    const module = await Test.createTestingModule({
      providers: [
        OtpAuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuthTokenService, useValue: {} },
        { provide: AuditService, useValue: { record: jest.fn() } },
        { provide: OtpEmailService, useValue: email },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue(codeSecret) },
        },
        { provide: PasswordResetService, useValue: passwordResets },
      ],
    }).compile();
    service = module.get(OtpAuthService);
  });

  it('does not claim delivery or persist a code when email delivery fails', async () => {
    const deliveryError = new Error('Delivery failed');
    email.sendPasswordResetCode.mockRejectedValue(deliveryError);

    await expect(
      service.requestOtp(
        {
          destination,
          type: OtpDestinationType.EMAIL,
          purpose: OtpPurpose.PASSWORD_RESET,
        } satisfies RequestOtpDto,
        context,
      ),
    ).rejects.toBe(deliveryError);

    expect(prisma.authOtp.upsert).not.toHaveBeenCalled();
  });

  it('does not send a code to an inactive account', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'inactive-user',
      isActive: false,
    });

    const result = await service.requestOtp(
      {
        destination,
        type: OtpDestinationType.EMAIL,
        purpose: OtpPurpose.PASSWORD_RESET,
      },
      context,
    );

    expect(result).toMatchObject({ success: true });
    expect(email.sendPasswordResetCode).not.toHaveBeenCalled();
    expect(prisma.authOtp.upsert).not.toHaveBeenCalled();
  });

  it('verifies the emailed code and creates a short-lived reset token', async () => {
    const resetExpiresAt = new Date(Date.now() + 60_000);
    passwordResets.createFromVerifiedEmail.mockResolvedValue({
      id: 'reset-id',
      expiresAt: resetExpiresAt,
      token: 'opaque-reset-token',
    });

    const requestResult = await service.requestOtp(
      {
        destination,
        type: OtpDestinationType.EMAIL,
        purpose: OtpPurpose.PASSWORD_RESET,
      },
      context,
    );
    expect(requestResult).not.toHaveProperty('debugCode');
    expect(sentCode).toMatch(/^\d{6}$/);
    if (!sentCode) throw new Error('Mock email did not capture the code');

    const codeHash = createHmac('sha256', codeSecret)
      .update(sentCode)
      .digest('hex');
    prisma.authOtp.findUnique.mockResolvedValueOnce({
      id: 'otp-id',
      codeHash,
      expiresAt: new Date(Date.now() + 5 * 60_000),
      attempts: 0,
    });

    const result = await service.verifyOtpForPasswordReset(
      { destination, otp: sentCode } satisfies VerifyOtpDto,
      context,
    );

    expect(result).toEqual({
      id: 'reset-id',
      expiresAt: resetExpiresAt,
      token: 'opaque-reset-token',
    });
    expect(prisma.authOtp.deleteMany).toHaveBeenCalledTimes(2);
    expect(passwordResets.createFromVerifiedEmail).toHaveBeenCalledWith(
      'active-user',
      context.ipAddress,
    );
  });
});
