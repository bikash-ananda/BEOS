import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';
import type { Environment } from '../config/environment';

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

  async sendVerificationCode(email: string, code: string): Promise<boolean> {
    if (!this.transporter || !this.sender) {
      if (this.isDevelopment) return false;
      throw new ServiceUnavailableException(
        'Email verification is not configured. Please contact the administrator.',
      );
    }

    const action = 'sign in to BEOS';
    try {
      await this.transporter.sendMail({
        from: this.sender,
        to: email,
        subject: 'Your BEOS sign-in code',
        text: `Use ${code} to ${action}. This code expires in 5 minutes. If you did not request it, you can ignore this email.`,
        html: `<p>Use <strong>${code}</strong> to ${action}.</p><p>This code expires in 5 minutes. If you did not request it, you can ignore this email.</p>`,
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
}
