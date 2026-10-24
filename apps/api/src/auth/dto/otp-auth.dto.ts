import { IsEmail, IsEnum, IsString, Length, Matches } from 'class-validator';

export enum OtpDestinationType {
  EMAIL = 'EMAIL',
  MOBILE = 'MOBILE',
}

export enum OtpPurpose {
  LOGIN = 'LOGIN',
  PASSWORD_RESET = 'PASSWORD_RESET',
  SIGNUP = 'SIGNUP',
}

export class RequestOtpDto {
  @IsEmail()
  destination: string;

  @IsEnum(OtpDestinationType)
  type: OtpDestinationType;

  @IsEnum(OtpPurpose)
  purpose: OtpPurpose;
}

export class VerifyOtpDto {
  @IsEmail()
  destination: string;

  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/, { message: 'OTP must be exactly 6 digits' })
  otp: string;
}

export class VerifyOtpLoginDto {
  @IsEmail()
  destination: string;

  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/, { message: 'OTP must be exactly 6 digits' })
  otp: string;
}
