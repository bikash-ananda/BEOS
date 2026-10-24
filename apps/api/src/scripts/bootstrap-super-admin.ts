import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { SUPER_ADMIN_EMAIL } from '../auth/auth.constants';
import { IdentitySeedService } from '../rbac/identity-seed.service';

async function bootstrap(): Promise<void> {
  const application = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const service = application.get(IdentitySeedService);
    const user = await service.bootstrapDesignatedSuperAdmin(
      process.env.BOOTSTRAP_SUPER_ADMIN_NAME?.trim() ||
        'BEOS Super Administrator',
    );
    process.stdout.write(
      `Designated Super Admin ready: ${SUPER_ADMIN_EMAIL} (${user.id})\n`,
    );
  } finally {
    await application.close();
  }
}

bootstrap().catch((error: unknown) => {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  Logger.error(
    `Super Admin bootstrap failed (${errorType}).`,
    undefined,
    'BootstrapSuperAdmin',
  );
  process.exitCode = 1;
});
