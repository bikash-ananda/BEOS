import { ForbiddenException } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth-user';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { CustomersService } from './customers.service';

const service = new CustomersService(
  {} as unknown as PrismaService,
  {} as unknown as AuditService,
);

const writer: AuthenticatedUser = {
  id: 'user-1',
  email: 'person@example.com',
  fullName: 'Customer Writer',
  branch: null,
  department: null,
  roles: [],
  permissions: ['customers.read', 'customers.write'],
  sessionFamilyId: 'session-1',
};

describe('CustomersService status permissions', () => {
  it('rejects a customer status during creation without customers.manage', async () => {
    await expect(
      service.create(writer, {
        name: 'Example Customer',
        email: 'customer@example.com',
        status: 'Blocked',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects status changes during updates without customers.manage', async () => {
    await expect(
      service.update(writer, 'customer-1', { status: 'Inactive' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects direct status management without customers.manage', async () => {
    await expect(
      service.setStatus(writer, 'customer-1', 'Blocked'),
    ).rejects.toThrow(ForbiddenException);
  });
});
