import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { Environment } from '../config/environment';
import { FilesModule } from '../files/files.module';
import { WebsiteContentController } from './website-content.controller';
import { WebsiteContentService } from './website-content.service';

@Module({
  imports: [
    ConfigModule,
    FilesModule,
    MulterModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) => ({
        limits: {
          fileSize: config.get('FILE_MAX_SIZE_BYTES', { infer: true }),
          files: 1,
        },
      }),
    }),
  ],
  controllers: [WebsiteContentController],
  providers: [WebsiteContentService],
})
export class WebsiteContentModule {}
