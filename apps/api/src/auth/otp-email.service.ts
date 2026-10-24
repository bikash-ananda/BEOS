import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';
import type { Environment } from '../config/environment';
import { SUPER_ADMIN_EMAIL } from './auth.constants';

@Injectable()
export class OtpEmailService {
  private readonly logger = new Logger(OtpEmailService.name);
  private readonly isDevelopment: boolean;
  private readonly transporter?: Transporter;
  private readonly sender?: string;

  constructor(config: ConfigService<Environment, true>) {
    this.isDevelopment =
      config.get('NODE_ENV', { infer: true }) === 'development';
    const host = config.get('SMTP_HOST', { infer: true });
    this.sender = config.get('SMTP_FROM', { infer: true });

    if (host) {
      const user = config.get('SMTP_USER', { infer: true });
      const password = config.get('SMTP_PASSWORD', { infer: true });
      this.transporter = nodemailer.createTransport({
        host,
        port: config.get('SMTP_PORT', { infer: true }),
        secure: config.get('SMTP_SECURE', { infer: true }),
        ...(user && password ? { auth: { user, pass: password } } : {}),
      });
    }
  }

  sendVerificationCode(email: string, code: string): Promise<boolean> {
    return this.sendCode(
      email,
      code,
      'Your BEOS sign-in code',
      'sign in to BEOS',
    );
  }

  sendSignupVerificationCode(email: string, code: string): Promise<boolean> {
    return this.sendCode(
      email,
      code,
      'Verify your BEOS registration',
      'verify your email address for your BEOS registration',
    );
  }

  sendPasswordResetCode(email: string, code: string): Promise<boolean> {
    return this.sendCode(
      email,
      code,
      'Your BEOS password reset code',
      'reset your BEOS password',
    );
  }

  async sendPendingRegistrationNotice(
    fullName: string,
    email: string,
  ): Promise<void> {
    if (!this.transporter || !this.sender) {
      this.logger.warn(
        'Pending registration notice was not sent because SMTP is not configured',
      );
      return;
    }

    try {
      await this.transporter.sendMail({
        from: this.sender,
        to: SUPER_ADMIN_EMAIL,
        subject: 'BEOS registration awaiting approval',
        text:
          `${fullName} (${email}) verified their email and is awaiting account approval. ` +
          'Review pending accounts in the BEOS administration area.',
      });
    } catch (error) {
      this.logger.error(
        'Could not deliver a pending registration notice',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  async sendRegistrationStatusNotice(
    email: string,
    approved: boolean,
  ): Promise<void> {
    if (!this.transporter || !this.sender) {
      this.logger.warn(
        'Registration status notice was not sent because SMTP is not configured',
      );
      return;
    }

    const subject = approved
      ? 'Your BEOS account is approved'
      : 'Your BEOS registration was not approved';
    const text = approved
      ? 'A Super Admin approved your BEOS account. You can now sign in using your email and password.'
      : 'A Super Admin reviewed your BEOS registration and did not approve access. Contact the BEOS administrator if you need more information.';
    try {
      await this.transporter.sendMail({
        from: this.sender,
        to: email,
        subject,
        text,
      });
    } catch (error) {
      this.logger.error(
        'Could not deliver a registration status notice',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  private async sendCode(
    email: string,
    code: string,
    subject: string,
    action: string,
  ): Promise<boolean> {
    if (!this.transporter || !this.sender) {
      if (this.isDevelopment) return false;
      throw new ServiceUnavailableException(
        'Email verification is not configured. Please contact the administrator.',
      );
    }

    try {
      await this.transporter.sendMail({
        from: this.sender,
        to: email,
        subject,
        text:
          'Use ' +
          code +
          ' to ' +
          action +
          '. This code expires in 5 minutes. If you did not request it, you can ignore this email.',
        html:
          '<p>Use <strong>' +
          code +
          '</strong> to ' +
          action +
          '.</p><p>This code expires in 5 minutes. If you did not request it, you can ignore this email.</p>',
      });
      return true;
    } catch (error) {
      this.logger.error(
        'Could not deliver a BEOS verification email',
        error instanceof Error ? error.message : undefined,
      );
      throw new ServiceUnavailableException(
        'We could not send your verification email. Please try again later.',
      );
    }
  }

  async sendPasswordChangedNotice(email: string): Promise<void> {
    if (!this.transporter || !this.sender) {
      this.logger.warn(
        'Password change notification email was not sent because SMTP is not configured',
      );
      return;
    }

    try {
      await this.transporter.sendMail({
        from: this.sender,
        to: email,
        subject: 'Your BEOS password was changed',
        text: 'This confirms that the password for your BEOS account was changed. If you did not make this change, contact your BEOS administrator immediately.',
        html: '<p>This confirms that the password for your BEOS account was changed.</p><p>If you did not make this change, contact your BEOS administrator immediately.</p>',
      });
    } catch (error) {
      this.logger.error(
        'Could not deliver a BEOS password-change notification',
        error instanceof Error ? error.message : undefined,
      );
    }
  }
}
