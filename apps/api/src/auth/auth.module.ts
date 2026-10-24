import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { Environment } from '../config/environment';
import { AuthController } from './auth.controller';
import { AuthCookieService } from './auth-cookie.service';
import { DevAuthService } from './dev-auth.service';
import { AuthService } from './auth.service';
import { AuthTokenService } from './auth-token.service';
import { AccessTokenGuard } from './guards/access-token.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { IdentityController } from './identity.controller';
import { InvitationService } from './invitation.service';
import { OtpEmailService } from './otp-email.service';
import { OtpAuthService } from './otp-auth.service';
import { PasswordResetService } from './password-reset.service';
import { PasswordService } from './password.service';
import { RegistrationService } from './registration.service';

@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) => ({
        secret: config.get('AUTH_ACCESS_SECRET', { infer: true }),
      }),
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) => ({
        throttlers: [
          {
            ttl: config.get('API_RATE_TTL_MS', { infer: true }),
            limit: config.get('API_RATE_LIMIT', { infer: true }),
          },
        ],
      }),
    }),
  ],
  controllers: [AuthController, IdentityController],
  providers: [
    AuthService,
    OtpEmailService,
    OtpAuthService,
    AuthTokenService,
    AuthCookieService,
    DevAuthService,
    InvitationService,
    PasswordResetService,
    RegistrationService,
    PasswordService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AccessTokenGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
  exports: [AuthTokenService, OtpAuthService, OtpEmailService, DevAuthService],
})
export class AuthModule {}
