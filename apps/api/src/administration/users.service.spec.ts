import { ForbiddenException } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth-user';
import type { AuditService } from '../audit/audit.service';
import type { NotificationsService } from '../notifications/notifications.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { OtpEmailService } from '../auth/otp-email.service';
import { UsersService } from './users.service';

describe('UsersService registration approval', () => {
  it('does not allow generic edits to assign roles before approval', async () => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'pending-user',
          email: 'new-user@example.com',
          accountStatus: 'PENDING',
          roles: [],
        }),
        update: jest.fn(),
      },
    };
    const service = new UsersService(
      prisma as unknown as PrismaService,
      {} as AuditService,
      {} as NotificationsService,
      {} as OtpEmailService,
    );
    const actor: AuthenticatedUser = {
      id: 'admin-user',
      email: 'admin@example.com',
      fullName: 'Admin',
      branch: null,
      department: null,
      roles: ['Super Admin'],
      permissions: [],
      sessionFamilyId: 'admin-session',
    };

    await expect(
      service.update('pending-user', { roleIds: ['role-1'] }, actor),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
