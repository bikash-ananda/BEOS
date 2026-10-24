import { BadRequestException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import { IdentitySeedService } from './identity-seed.service';

describe('IdentitySeedService bootstrapAdmin', () => {
  it('reserves the Super Admin role for the designated administrator email', async () => {
    const service = new IdentitySeedService({} as PrismaService);

    await expect(
      service.bootstrapAdmin({
        email: 'other-admin@example.test',
        fullName: 'Other Admin',
        password: 'Test-Password-2026!',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
