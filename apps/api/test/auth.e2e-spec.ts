import { INestApplication, ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import type { Express } from 'express';
import { AppModule } from '../src/app.module';
import { SUPER_ADMIN_EMAIL } from '../src/auth/auth.constants';
import { OtpEmailService } from '../src/auth/otp-email.service';
import { configureApp } from '../src/bootstrap/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';
import { IdentitySeedService } from '../src/rbac/identity-seed.service';

const adminEmail = SUPER_ADMIN_EMAIL;
const employeeEmail = 'e2e-employee@example.test';
const signupEmail = 'e2e-signup@example.test';
const rejectedSignupEmail = 'e2e-rejected-signup@example.test';
const testEmails = [
  adminEmail,
  employeeEmail,
  signupEmail,
  rejectedSignupEmail,
];
const employeePassword = 'Employee-Password-2026!';
const resetPassword = 'Reset-Password-2026!';
const adminResetPassword = 'Admin-Reset-Password-2026!';
const finalPassword = 'Final-Password-2026!';
let rejectResetEmail = false;
let deliveredResetCode: string | undefined;
let deliveredSignupCode: string | undefined;
let deliveredLoginCode: string | undefined;

function extractCookie(
  response: { headers: Record<string, unknown> },
  name: string,
): string {
  const values = response.headers['set-cookie'];
  if (!Array.isArray(values)) throw new Error('Expected response cookies');

  const cookie = values.find(
    (value): value is string =>
      typeof value === 'string' && value.startsWith(`${name}=`),
  );
  if (!cookie) throw new Error(`Expected ${name} cookie`);
  return cookie.split(';', 1)[0];
}

describe('Identity and access (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  async function cleanTestIdentity(): Promise<void> {
    const users = await prisma.user.findMany({
      where: { email: { in: testEmails } },
      select: { id: true },
    });

    const userIds = users.map(({ id }) => id);

    await prisma.authOtp.deleteMany({
      where: { destination: { in: testEmails } },
    });
    await prisma.passwordReset.deleteMany({
      where: {
        OR: [{ userId: { in: userIds } }, { createdById: { in: userIds } }],
      },
    });
    await prisma.invitation.deleteMany({
      where: {
        OR: [{ email: { in: testEmails } }, { invitedById: { in: userIds } }],
      },
    });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }

  async function loginAdmin(
    agent: ReturnType<typeof request.agent>,
    clientIp: string,
  ) {
    deliveredLoginCode = undefined;
    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .set('X-Forwarded-For', clientIp)
      .send({
        destination: adminEmail,
        type: 'EMAIL',
        purpose: 'LOGIN',
      })
      .expect(200);
    if (!deliveredLoginCode) {
      throw new Error('Mock sign-in email did not capture a verification code');
    }
    await agent
      .post('/api/v1/auth/otp/login')
      .set('X-Forwarded-For', clientIp)
      .send({ destination: adminEmail, otp: deliveredLoginCode })
      .expect(200);
  }

  beforeAll(async () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl || !new URL(databaseUrl).pathname.endsWith('_test')) {
      throw new Error(
        'Authentication e2e tests require a dedicated database ending in _test',
      );
    }
    const module = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(OtpEmailService)
      .useValue({
        sendPasswordResetCode: (_email: string, code: string) => {
          if (rejectResetEmail) {
            return Promise.reject(
              new ServiceUnavailableException('Mock email delivery failed'),
            );
          }
          deliveredResetCode = code;
          return Promise.resolve(true);
        },
        sendPasswordChangedNotice: () => Promise.resolve(),
        sendVerificationCode: (_email: string, code: string) => {
          deliveredLoginCode = code;
          return Promise.resolve(true);
        },
        sendSignupVerificationCode: (_email: string, code: string) => {
          deliveredSignupCode = code;
          return Promise.resolve(true);
        },
        sendPendingRegistrationNotice: () => Promise.resolve(),
        sendRegistrationStatusNotice: () => Promise.resolve(),
      })
      .compile();
    app = module.createNestApplication();
    configureApp(app);
    // Keep separate test clients in separate throttle buckets.
    const expressApp = app.getHttpAdapter().getInstance() as Express;
    expressApp.set('trust proxy', 1);
    await app.init();

    prisma = app.get(PrismaService);
    await cleanTestIdentity();
    await app
      .get(IdentitySeedService)
      .bootstrapDesignatedSuperAdmin('E2E Administrator');
  });

  afterAll(async () => {
    await cleanTestIdentity();
    await app.close();
  });

  it('requires verified email and Super Admin approval before signup access', async () => {
    const signupClientIp = '198.51.100.30';
    deliveredSignupCode = undefined;
    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .set('X-Forwarded-For', signupClientIp)
      .send({
        destination: signupEmail,
        type: 'EMAIL',
        purpose: 'SIGNUP',
      })
      .expect(200);
    expect(deliveredSignupCode).toMatch(/^\d{6}$/);
    if (!deliveredSignupCode) {
      throw new Error('Mock signup email did not capture a verification code');
    }

    await request(app.getHttpServer())
      .post('/api/v1/auth/signup/verify')
      .set('X-Forwarded-For', signupClientIp)
      .send({
        email: signupEmail,
        otp: deliveredSignupCode,
        fullName: 'Pending Signup',
        password: 'Signup-Password-2026!',
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ success: true, status: 'PENDING' });
      });

    const pendingUser = await prisma.user.findUniqueOrThrow({
      where: { email: signupEmail },
      include: { roles: true },
    });
    expect(pendingUser).toMatchObject({
      isActive: false,
      accountStatus: 'PENDING',
      roles: [],
    });
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', signupClientIp)
      .send({ email: signupEmail, password: 'Signup-Password-2026!' })
      .expect(401);

    const adminAgent = request.agent(app.getHttpServer());
    await loginAdmin(adminAgent, '198.51.100.35');
    const engineerRole = await prisma.role.findUniqueOrThrow({
      where: { name: 'Engineer' },
    });
    await adminAgent
      .post(`/api/v1/identity/users/${pendingUser.id}/approve`)
      .send({ roleIds: [engineerRole.id] })
      .expect(201);
    const approvedUser = await prisma.user.findUniqueOrThrow({
      where: { id: pendingUser.id },
      include: { roles: { include: { role: true } } },
    });
    expect(approvedUser).toMatchObject({
      isActive: true,
      accountStatus: 'APPROVED',
    });
    expect(approvedUser.roles.map(({ role }) => role.name)).toEqual([
      'Engineer',
    ]);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', '198.51.100.32')
      .send({ email: signupEmail, password: 'Signup-Password-2026!' })
      .expect(200);

    deliveredSignupCode = undefined;
    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .set('X-Forwarded-For', '198.51.100.33')
      .send({
        destination: rejectedSignupEmail,
        type: 'EMAIL',
        purpose: 'SIGNUP',
      })
      .expect(200);
    if (!deliveredSignupCode) {
      throw new Error('Mock signup email did not capture a verification code');
    }
    await request(app.getHttpServer())
      .post('/api/v1/auth/signup/verify')
      .set('X-Forwarded-For', '198.51.100.33')
      .send({
        email: rejectedSignupEmail,
        otp: deliveredSignupCode,
        fullName: 'Rejected Signup',
        password: 'Signup-Password-2026!',
      })
      .expect(200);
    const rejectedUser = await prisma.user.findUniqueOrThrow({
      where: { email: rejectedSignupEmail },
    });
    await adminAgent
      .post(`/api/v1/identity/users/${rejectedUser.id}/reject`)
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', '198.51.100.34')
      .send({
        email: rejectedSignupEmail,
        password: 'Signup-Password-2026!',
      })
      .expect(401);
  });

  it('enforces invitation, rotation, replay, reset, and logout boundaries', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    const adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', '198.51.100.31')
      .send({ email: adminEmail, password: 'ignored-password' })
      .expect(401);
    await loginAdmin(adminAgent, '198.51.100.32');
    const meResponse = await adminAgent.get('/api/v1/auth/me').expect(200);
    expect(meResponse.body).toMatchObject({
      user: {
        email: adminEmail,
        roles: ['Super Admin'],
      },
    });
    const designatedAdmin = await prisma.user.findUniqueOrThrow({
      where: { email: adminEmail },
    });
    await adminAgent
      .patch(`/api/v1/identity/users/${designatedAdmin.id}`)
      .send({ isActive: false })
      .expect(403);
    await adminAgent
      .post('/api/v1/identity/password-resets')
      .send({ email: adminEmail })
      .expect(403);

    const engineerRole = await prisma.role.findUniqueOrThrow({
      where: { name: 'Engineer' },
    });
    const invitationResponse = await adminAgent
      .post('/api/v1/identity/invitations')
      .send({ email: employeeEmail, roleIds: [engineerRole.id] })
      .expect(201);
    const invitationBody = invitationResponse.body as {
      id: string;
      token: string;
    };

    const expiredResponse = await adminAgent
      .post('/api/v1/identity/invitations')
      .send({ email: 'expired@example.test', roleIds: [engineerRole.id] })
      .expect(201);
    const expiredInvitation = expiredResponse.body as {
      id: string;
      token: string;
    };
    await prisma.invitation.update({
      where: { id: expiredInvitation.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    await request(app.getHttpServer())
      .post('/api/v1/auth/accept-invite')
      .send({
        token: expiredInvitation.token,
        fullName: 'Expired Employee',
        password: employeePassword,
      })
      .expect(400);

    const revokedResponse = await adminAgent
      .post('/api/v1/identity/invitations')
      .send({ email: 'revoked@example.test', roleIds: [engineerRole.id] })
      .expect(201);
    const revokedInvitation = revokedResponse.body as {
      id: string;
      token: string;
    };
    await adminAgent
      .post(`/api/v1/identity/invitations/${revokedInvitation.id}/revoke`)
      .expect(204);
    await request(app.getHttpServer())
      .post('/api/v1/auth/accept-invite')
      .send({
        token: revokedInvitation.token,
        fullName: 'Revoked Employee',
        password: employeePassword,
      })
      .expect(400);

    const acceptResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/accept-invite')
      .send({
        token: invitationBody.token,
        fullName: 'E2E Employee',
        password: employeePassword,
      })
      .expect(201);
    const originalRefreshCookie = extractCookie(acceptResponse, 'beos_refresh');

    await request(app.getHttpServer())
      .post('/api/v1/auth/accept-invite')
      .send({
        token: invitationBody.token,
        fullName: 'E2E Employee',
        password: employeePassword,
      })
      .expect(400);

    const refreshResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', originalRefreshCookie)
      .expect(200);
    const rotatedAccessCookie = extractCookie(refreshResponse, 'beos_access');

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', originalRefreshCookie)
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', rotatedAccessCookie)
      .expect(401);

    const employeeAgent = request.agent(app.getHttpServer());
    await employeeAgent
      .post('/api/v1/auth/login')
      .send({ email: employeeEmail, password: employeePassword })
      .expect(200);

    deliveredResetCode = undefined;
    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({
        destination: 'missing-account@example.test',
        type: 'EMAIL',
        purpose: 'PASSWORD_RESET',
      })
      .expect(200);
    expect(deliveredResetCode).toBeUndefined();

    rejectResetEmail = true;
    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({
        destination: employeeEmail,
        type: 'EMAIL',
        purpose: 'PASSWORD_RESET',
      })
      .expect(503);
    expect(
      await prisma.authOtp.findUnique({
        where: {
          purpose_destination: {
            purpose: 'PASSWORD_RESET',
            destination: employeeEmail,
          },
        },
      }),
    ).toBeNull();

    rejectResetEmail = false;
    deliveredResetCode = undefined;
    const otpRequest = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({
        destination: employeeEmail,
        type: 'EMAIL',
        purpose: 'PASSWORD_RESET',
      })
      .expect(200);
    expect(otpRequest.body).toMatchObject({ success: true });
    expect(otpRequest.body).not.toHaveProperty('debugCode');
    expect(deliveredResetCode).toMatch(/^\d{6}$/);
    if (!deliveredResetCode) {
      throw new Error('Mock reset email did not capture a verification code');
    }

    const verifiedOtp = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/password-reset/verify')
      .send({ destination: employeeEmail, otp: deliveredResetCode })
      .expect(200);
    const verifiedOtpBody = verifiedOtp.body as { token: string };
    expect(verifiedOtpBody.token).toEqual(expect.any(String));
    await request(app.getHttpServer())
      .post('/api/v1/auth/complete-password-reset')
      .send({ token: verifiedOtpBody.token, password: resetPassword })
      .expect(204);
    await employeeAgent.get('/api/v1/auth/me').expect(401);

    const resetResponse = await adminAgent
      .post('/api/v1/identity/password-resets')
      .send({ email: employeeEmail })
      .expect(201);
    const resetBody = resetResponse.body as { token: string };
    await request(app.getHttpServer())
      .post('/api/v1/auth/complete-password-reset')
      .send({ token: resetBody.token, password: adminResetPassword })
      .expect(204);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: employeeEmail, password: employeePassword })
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: employeeEmail, password: resetPassword })
      .expect(401);
    await employeeAgent
      .post('/api/v1/auth/login')
      .send({ email: employeeEmail, password: adminResetPassword })
      .expect(200);
    await employeeAgent
      .post('/api/v1/auth/change-password')
      .send({ currentPassword: adminResetPassword, newPassword: finalPassword })
      .expect(204);
    await employeeAgent.get('/api/v1/auth/me').expect(401);

    const finalAgent = request.agent(app.getHttpServer());
    await finalAgent
      .post('/api/v1/auth/login')
      .send({ email: employeeEmail, password: finalPassword })
      .set('X-Forwarded-For', '198.51.100.10')
      .expect(200);
    await finalAgent
      .post('/api/v1/identity/invitations')
      .send({ email: 'forbidden@example.test', roleIds: [engineerRole.id] })
      .expect(403);
    const activeEmployee = await prisma.user.findUniqueOrThrow({
      where: { email: employeeEmail },
    });
    await prisma.user.update({
      where: { id: activeEmployee.id },
      data: { isActive: false },
    });
    await finalAgent.get('/api/v1/auth/me').expect(401);
    await prisma.user.update({
      where: { id: activeEmployee.id },
      data: { isActive: true },
    });
    await finalAgent.post('/api/v1/auth/logout-all').expect(204);
    await finalAgent.get('/api/v1/auth/me').expect(401);

    const logoutAgent = request.agent(app.getHttpServer());
    await logoutAgent
      .post('/api/v1/auth/login')
      .send({ email: employeeEmail, password: finalPassword })
      .set('X-Forwarded-For', '198.51.100.11')
      .expect(200);
    await logoutAgent.post('/api/v1/auth/logout').expect(204);
    await logoutAgent.get('/api/v1/auth/me').expect(401);

    const employee = await prisma.user.findUniqueOrThrow({
      where: { email: employeeEmail },
    });
    expect(
      await prisma.auditLog.count({ where: { userId: employee.id } }),
    ).toBeGreaterThanOrEqual(5);
  });

  it('limits repeated password login attempts from one client', async () => {
    const clientIp = '198.51.100.20';
    for (let attempt = 0; attempt < 5; attempt++) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .set('X-Forwarded-For', clientIp)
        .send({ email: 'missing@example.test', password: 'invalid-password' })
        .expect(401);
    }

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', clientIp)
      .send({ email: 'missing@example.test', password: 'invalid-password' })
      .expect(429);
  });
});
