import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { Public } from '../auth/decorators/public.decorator';
import {
  PublicChatFeedbackDto,
  PublicChatRequestDto,
} from './public-chat.dto';
import { PublicChatService, type UploadedChatImage } from './public-chat.service';

const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

@Controller('public-chat')
export class PublicChatController {
  constructor(private readonly chat: PublicChatService) {}

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post()
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 4 * 1024 * 1024 },
      fileFilter: (_request, file, callback) => {
        if (!imageTypes.has(file.mimetype)) {
          callback(
            new BadRequestException('Use a PNG, JPEG, or WebP image.'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  ask(
    @Body() input: PublicChatRequestDto,
    @UploadedFile() image?: UploadedChatImage,
  ) {
    return this.chat.answer(input, image);
  }

  @Public()
  @Throttle({ default: { limit: 12, ttl: 60_000 } })
  @Post('feedback')
  @HttpCode(202)
  feedback(@Body() input: PublicChatFeedbackDto, @Req() request: Request) {
    const userAgent = request.headers['user-agent'] ?? '';
    return this.chat.recordFeedback(
      input,
      request.ip ?? 'unknown',
      Array.isArray(userAgent) ? userAgent.join(' ') : userAgent,
    );
  }
}
