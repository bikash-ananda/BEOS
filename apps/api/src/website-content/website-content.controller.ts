import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { createReadStream } from 'node:fs';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSION_KEYS } from '../rbac/permissions';
import { UpdateWebsiteContentDto } from './website-content.dto';
import { WebsiteContentService } from './website-content.service';
import type { UploadedWebsiteMedia } from './website-content.service';

@Controller('website')
export class WebsiteContentController {
  constructor(private readonly content: WebsiteContentService) {}

  @Public()
  @Get('content')
  publicContent() {
    return this.content.publicContent();
  }

  @Public()
  @Get('media/:id')
  async media(
    @Param('id') id: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const image = await this.content.mediaPath(id);
    response.set({
      'Content-Type': image.mimeType,
      'Content-Length': String(image.sizeBytes),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    });
    return new StreamableFile(createReadStream(image.path));
  }

  @RequirePermissions(PERMISSION_KEYS.websiteContentManage)
  @Get('manage/content')
  manageContent() {
    return this.content.manageContent();
  }

  @RequirePermissions(PERMISSION_KEYS.websiteContentManage)
  @Put('manage/content')
  updateContent(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
    @Body() input: UpdateWebsiteContentDto,
  ) {
    return this.content.updateContent(input, user, request.ip);
  }

  @RequirePermissions(PERMISSION_KEYS.websiteContentManage)
  @Post('manage/media')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  uploadMedia(
    @UploadedFile() file: UploadedWebsiteMedia | undefined,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.content.uploadMedia(file, user, request.ip);
  }
}
