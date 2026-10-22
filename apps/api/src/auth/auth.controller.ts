import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { AuthenticatedUser } from './auth-user';
import { ACCESS_COOKIE, REFRESH_COOKIE } from './auth.constants';
import { AuthCookieService } from './auth-cookie.service';
import { getClientContext, getCookie } from './auth-request';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import {
  AcceptInvitationDto,
  ChangePasswordDto,
  CompletePasswordResetDto,
  LoginDto,
  RequestOtpDto,
  VerifyOtpLoginDto,
  VerifyOtpSignupDto,
} from './dto';
import { InvitationService } from './invitation.service';
import { OtpAuthService } from './otp-auth.service';
import { PasswordResetService } from './password-reset.service';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly otpAuth: OtpAuthService,
    private readonly invitations: InvitationService,
    private readonly passwordResets: PasswordResetService,
    private readonly cookies: AuthCookieService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() input: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.login(input, getClientContext(request));
    this.cookies.set(response, result.accessToken, result.refreshToken);
    return { user: result.user };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('otp/request')
  @HttpCode(HttpStatus.OK)
  async requestOtp(@Body() input: RequestOtpDto, @Req() request: Request) {
    return this.otpAuth.requestOtp(input, getClientContext(request));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('otp/login')
  @HttpCode(HttpStatus.OK)
  async loginWithOtp(
    @Body() input: VerifyOtpLoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.otpAuth.verifyOtpAndLogin(
      input,
      getClientContext(request),
    );
    this.cookies.set(response, result.accessToken, result.refreshToken);
    return { user: result.user };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('otp/signup')
  @HttpCode(HttpStatus.CREATED)
  async signupWithOtp(
    @Body() input: VerifyOtpSignupDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.otpAuth.verifyOtpAndSignup(
      input,
      getClientContext(request),
    );
    this.cookies.set(response, result.accessToken, result.refreshToken);
    return { user: result.user };
  }

  @Public()
  @Get('location/verify')
  verifyLocation(
    @Req() request: Request,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
  ) {
    const latitude = lat ? Number.parseFloat(lat) : undefined;
    const longitude = lng ? Number.parseFloat(lng) : undefined;
    return this.otpAuth.validateNepalRegion(
      getClientContext(request),
      latitude,
      longitude,
    );
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken = getCookie(request, REFRESH_COOKIE);
    if (!refreshToken)
      throw new UnauthorizedException('Authentication required');

    const result = await this.auth.refresh(
      refreshToken,
      getClientContext(request),
    );
    this.cookies.set(response, result.accessToken, result.refreshToken);
    return { user: result.user };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('accept-invite')
  async acceptInvitation(
    @Body() input: AcceptInvitationDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.invitations.accept(
      input,
      getClientContext(request),
    );
    this.cookies.set(response, result.accessToken, result.refreshToken);
    return { user: result.user };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('complete-password-reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  async completePasswordReset(
    @Body() input: CompletePasswordResetDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.passwordResets.complete(input, request.ip);
    this.cookies.clear(response);
  }

  @ApiCookieAuth(ACCESS_COOKIE)
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return { user };
  }

  @ApiCookieAuth(ACCESS_COOKIE)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.logout(user.id, user.sessionFamilyId, request.ip);
    this.cookies.clear(response);
  }

  @ApiCookieAuth(ACCESS_COOKIE)
  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.logoutAll(user.id, request.ip);
    this.cookies.clear(response);
  }

  @ApiCookieAuth(ACCESS_COOKIE)
  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: ChangePasswordDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.changePassword(user.id, input, request.ip);
    this.cookies.clear(response);
  }
}
