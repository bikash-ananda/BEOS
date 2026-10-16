import type { AuthenticatedUser } from '../auth/auth-user';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from './projects.service';

const service = new ProjectsService(
  {} as unknown as PrismaService,
  {} as unknown as AuditService,
);

function user(permissions: string[]): AuthenticatedUser {
  return {
    id: 'user-1',
    email: 'person@example.com',
    fullName: 'Project Person',
    branch: null,
    department: null,
    roles: [],
    permissions,
    sessionFamilyId: 'session-1',
  };
}

describe('ProjectsService access scope', () => {
  it('limits ordinary project readers to projects they manage, create, or join', () => {
    expect(service.visibleWhere(user(['projects.read']))).toEqual({
      OR: [
        { managerId: 'user-1' },
        { createdById: 'user-1' },
        { members: { some: { userId: 'user-1' } } },
      ],
    });
  });

  it('allows project managers with projects.manage to see every project', () => {
    expect(
      service.visibleWhere(user(['projects.read', 'projects.manage'])),
    ).toEqual({});
    expect(service.canSeeAll(user(['projects.manage']))).toBe(true);
  });

  it('checks finance visibility independently from project administration', () => {
    expect(service.canSeeFinance(user(['projects.read']))).toBe(false);
    expect(service.canSeeFinance(user(['projects.finance']))).toBe(true);
  });
});
