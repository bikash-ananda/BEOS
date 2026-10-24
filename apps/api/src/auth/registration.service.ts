import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { ClientContext } from './auth-request';
import { SUPER_ADMIN_EMAIL } from './auth.constants';
import { CompleteSignupDto } from './dto/complete-signup.dto';
import { OtpAuthService } from './otp-auth.service';
import { OtpEmailService } from './otp-email.service';
import { PasswordService } from './password.service';

@Injectable()
export class RegistrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly otpAuth: OtpAuthService,
    private readonly passwords: PasswordService,
    private readonly audit: AuditService,
    private readonly email: OtpEmailService,
  ) {}

  async completeSignup(input: CompleteSignupDto, context: ClientContext) {
    const email = input.email.trim().toLowerCase();
    await this.otpAuth.consumeSignupOtp(email, input.otp);

    if (email === SUPER_ADMIN_EMAIL) {
      throw new ConflictException(
        'This administrator account must be initialized through the secure bootstrap procedure.',
      );
    }

    const passwordHash = await this.passwords.hash(input.password);
    try {
      const user = await this.prisma.$transaction(async (transaction) => {
        const created = await transaction.user.create({
          data: {
            email,
            fullName: input.fullName.trim(),
            passwordHash,
            isActive: false,
            accountStatus: 'PENDING',
          },
          select: {
            id: true,
            email: true,
            fullName: true,
            accountStatus: true,
          },
        });
        await this.audit.record(
          {
            action: 'identity.registration_pending',
            entityType: 'User',
            entityId: created.id,
            userId: created.id,
            ipAddress: context.ipAddress,
            metadata: { email: created.email },
          },
          transaction,
        );
        return created;
      });

      await this.email.sendPendingRegistrationNotice(user.fullName, user.email);
      return {
        success: true,
        status: user.accountStatus,
        message:
          'Your email is verified. Your BEOS account is awaiting Super Admin approval. You can sign in after it is approved.',
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return {
          success: true,
          status: 'PENDING',
          message:
            'If this registration can be accepted, it is awaiting administrator review.',
        };
      }
      throw error;
    }
  }
}
