import { UnauthorizedException } from '@nestjs/common';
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
import { SUPER_ADMIN_EMAIL } from './auth.constants';

const destination = 'admin@example.test';
const codeSecret = 'test-only-code-secret';
const context: ClientContext = { ipAddress: '127.0.0.1' };

type MockOtpRecord = {
  id: string;
  destination: string;
  purpose: OtpPurpose;
  codeHash: string;
  expiresAt: Date;
  requestedAt: Date;
  attempts: number;
};

type MockOtpData = Omit<MockOtpRecord, 'id' | 'attempts'> & {
  attempts?: number;
};

describe('OtpAuthService password reset', () => {
  let service: OtpAuthService;
  let sentCode: string | undefined;
  let storedOtp: MockOtpRecord | undefined;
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
    storedOtp = undefined;
    prisma = {
      authOtp: {
        deleteMany: jest.fn(
          ({
            where,
          }: {
            where: {
              id?: string;
              codeHash?: string;
              expiresAt?: { lte?: Date; gt?: Date };
            };
          }) => {
            if (where.expiresAt?.lte) {
              const isExpired =
                storedOtp !== undefined &&
                storedOtp.expiresAt <= where.expiresAt.lte;
              if (isExpired) storedOtp = undefined;
              return Promise.resolve({ count: isExpired ? 1 : 0 });
            }

            const canConsume =
              storedOtp !== undefined &&
              where.id === storedOtp.id &&
              where.codeHash === storedOtp.codeHash &&
              where.expiresAt?.gt !== undefined &&
              storedOtp.expiresAt > where.expiresAt.gt;
            if (canConsume) storedOtp = undefined;
            return Promise.resolve({ count: canConsume ? 1 : 0 });
          },
        ),
        findUnique: jest.fn(() => Promise.resolve(storedOtp ?? null)),
        upsert: jest.fn(
          ({
            create,
            update,
          }: {
            create: MockOtpData;
            update: Partial<MockOtpData>;
          }) => {
            const data = { ...create, ...update };
            storedOtp = {
              ...data,
              id: storedOtp?.id ?? 'otp-id',
              attempts: data.attempts ?? 0,
            };
            return Promise.resolve(storedOtp);
          },
        ),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'active-user',
          isActive: true,
          accountStatus: 'APPROVED',
          roles: [],
        }),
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
    expect(storedOtp?.codeHash).toBe(
      createHmac('sha256', codeSecret).update(sentCode).digest('hex'),
    );
    expect(storedOtp?.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(storedOtp?.expiresAt.getTime()).toBeLessThanOrEqual(
      Date.now() + 5 * 60_000,
    );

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
    expect(storedOtp).toBeUndefined();
    expect(passwordResets.createFromVerifiedEmail).toHaveBeenCalledWith(
      'active-user',
      context.ipAddress,
    );
    await expect(
      service.verifyOtpForPasswordReset(
        { destination, otp: sentCode } satisfies VerifyOtpDto,
        context,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('restricts email-code login to the designated Super Admin account', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'other-admin',
      isActive: true,
      accountStatus: 'APPROVED',
      roles: [{ role: { name: 'Super Admin' } }],
    });
    await expect(
      service.requestOtp(
        {
          destination,
          type: OtpDestinationType.EMAIL,
          purpose: OtpPurpose.LOGIN,
        },
        context,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(email.sendVerificationCode).not.toHaveBeenCalled();

    prisma.user.findUnique.mockResolvedValue({
      id: 'wrong-role',
      isActive: true,
      accountStatus: 'APPROVED',
      roles: [{ role: { name: 'Engineer' } }],
    });
    await expect(
      service.requestOtp(
        {
          destination: SUPER_ADMIN_EMAIL,
          type: OtpDestinationType.EMAIL,
          purpose: OtpPurpose.LOGIN,
        },
        context,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(email.sendVerificationCode).not.toHaveBeenCalled();
  });
});
