import type { PrismaService } from '../../src/prisma/prisma.service';
import type { IdentitySeedService } from '../../src/rbac/identity-seed.service';
import type { PasswordService } from '../../src/auth/password.service';

interface PasswordAdminInput {
  email: string;
  fullName: string;
  password: string;
}

export async function createPasswordAdmin(
  prisma: PrismaService,
  identitySeed: IdentitySeedService,
  passwords: PasswordService,
  input: PasswordAdminInput,
) {
  await identitySeed.seedRbac();
  const director = await prisma.role.findUniqueOrThrow({
    where: { name: 'Director' },
    select: { id: true },
  });
  return prisma.user.create({
    data: {
      email: input.email.trim().toLowerCase(),
      fullName: input.fullName.trim(),
      passwordHash: await passwords.hash(input.password),
      roles: { create: { roleId: director.id } },
    },
    select: { id: true, email: true, fullName: true },
  });
}
