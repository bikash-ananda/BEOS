import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { extname } from 'node:path';
import { AuditService } from '../audit/audit.service';
import { AuthenticatedUser } from '../auth/auth-user';
import { Environment } from '../config/environment';
import { FILE_STORAGE } from '../files/file-storage';
import type { FileStorage } from '../files/file-storage';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateWebsiteContentDto } from './website-content.dto';

const CONTENT_ID = 'public';
const publishedImagePath =
  /^(?:\/(?:mitra|site)\/[A-Za-z0-9/_\-.]+|\/api\/v1\/website\/media\/[a-z0-9]+)$/;

export interface UploadedWebsiteMedia {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class WebsiteContentService {
  private readonly maxImageSize: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    config: ConfigService<Environment, true>,
    @Inject(FILE_STORAGE) private readonly storage: FileStorage,
  ) {
    this.maxImageSize = config.get('FILE_MAX_SIZE_BYTES', { infer: true });
  }

  async publicContent() {
    const content = await this.prisma.websiteContent.findUnique({
      where: { id: CONTENT_ID },
    });
    if (!content) {
      return { initialized: false, teamMembers: [], projects: [], landing: {} };
    }
    return {
      initialized: true,
      teamMembers: this.asRecords(content.teamMembers).filter(
        (item) => item.published === true,
      ),
      projects: this.asRecords(content.projects).filter(
        (item) => item.published === true,
      ),
      landing: this.asRecord(content.landing),
    };
  }

  async manageContent() {
    const content = await this.prisma.websiteContent.findUnique({
      where: { id: CONTENT_ID },
    });
    return {
      initialized: Boolean(content),
      teamMembers: content ? this.asRecords(content.teamMembers) : [],
      projects: content ? this.asRecords(content.projects) : [],
      landing: content ? this.asRecord(content.landing) : {},
    };
  }

  async updateContent(
    input: UpdateWebsiteContentDto,
    user: AuthenticatedUser,
    ipAddress?: string,
  ) {
    this.assertUniqueIds(input.teamMembers, 'team member');
    this.assertUniqueIds(input.projects, 'project');
    if (
      input.landing.heroImage &&
      !publishedImagePath.test(input.landing.heroImage)
    ) {
      throw new BadRequestException(
        'Website hero image must use an uploaded or local image',
      );
    }
    if (
      input.landing.logoImage &&
      !publishedImagePath.test(input.landing.logoImage)
    ) {
      throw new BadRequestException(
        'Website logo must use an uploaded or local image',
      );
    }
    for (const item of [...input.teamMembers, ...input.projects]) {
      const imagePaths = [
        'image' in item ? item.image : undefined,
        'images' in item ? item.images : undefined,
      ].flatMap((value) => (Array.isArray(value) ? value : [value]));
      if (
        imagePaths.some((value) => value && !publishedImagePath.test(value))
      ) {
        throw new BadRequestException(
          'Website images must use an uploaded or local image',
        );
      }
    }

    const teamMembers = JSON.parse(
      JSON.stringify(input.teamMembers),
    ) as Prisma.InputJsonValue;
    const projects = JSON.parse(
      JSON.stringify(input.projects),
    ) as Prisma.InputJsonValue;
    const landing = JSON.parse(
      JSON.stringify(input.landing),
    ) as Prisma.InputJsonValue;
    await this.prisma.$transaction(async (transaction) => {
      await transaction.websiteContent.upsert({
        where: { id: CONTENT_ID },
        create: { id: CONTENT_ID, teamMembers, projects, landing },
        update: { teamMembers, projects, landing },
      });
      await this.audit.record(
        {
          action: 'website.content_updated',
          entityType: 'WebsiteContent',
          entityId: CONTENT_ID,
          userId: user.id,
          ipAddress,
          metadata: {
            teamMemberCount: input.teamMembers.length,
            projectCount: input.projects.length,
            landingFields: Object.keys(input.landing),
          },
        },
        transaction,
      );
    });
    return this.manageContent();
  }

  async uploadMedia(
    file: UploadedWebsiteMedia | undefined,
    user: AuthenticatedUser,
    ipAddress?: string,
  ) {
    if (!file?.buffer?.length) throw new BadRequestException('Choose an image');
    if (file.size > this.maxImageSize) {
      throw new BadRequestException('Image exceeds the configured size limit');
    }
    const mimeType = this.detectImageType(file.buffer, file.originalname);
    const originalName =
      Array.from(file.originalname, (character) => {
        const code = character.charCodeAt(0);
        return character === '/' ||
          character === '\\' ||
          code <= 0x1f ||
          code === 0x7f
          ? '_'
          : character;
      })
        .join('')
        .slice(0, 180) || 'website-image';
    const stored = await this.storage.write(file.buffer);
    try {
      const record = await this.prisma.$transaction(async (transaction) => {
        const media = await transaction.websiteMedia.create({
          data: {
            originalName,
            storageKey: stored.key,
            mimeType,
            sizeBytes: stored.sizeBytes,
            sha256: stored.sha256,
            uploadedById: user.id,
          },
          select: {
            id: true,
            originalName: true,
            mimeType: true,
            sizeBytes: true,
          },
        });
        await this.audit.record(
          {
            action: 'website.media_uploaded',
            entityType: 'WebsiteMedia',
            entityId: media.id,
            userId: user.id,
            ipAddress,
            metadata: { mimeType, sizeBytes: media.sizeBytes },
          },
          transaction,
        );
        return media;
      });
      return {
        ...record,
        imageUrl: `/api/v1/website/media/${record.id}`,
      };
    } catch (error) {
      await this.storage.delete(stored.key);
      throw error;
    }
  }

  async mediaPath(id: string) {
    const media = await this.prisma.websiteMedia.findUnique({
      where: { id },
      select: { storageKey: true, mimeType: true, sizeBytes: true },
    });
    if (!media) throw new NotFoundException('Website image not found');
    return { path: await this.storage.pathFor(media.storageKey), ...media };
  }

  private detectImageType(buffer: Buffer, name: string) {
    const extension = extname(name).toLowerCase();
    if (
      extension === '.png' &&
      buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    )
      return 'image/png';
    if (
      ['.jpg', '.jpeg'].includes(extension) &&
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    )
      return 'image/jpeg';
    if (
      extension === '.webp' &&
      buffer.subarray(0, 4).toString() === 'RIFF' &&
      buffer.subarray(8, 12).toString() === 'WEBP'
    )
      return 'image/webp';
    throw new BadRequestException('Use a valid PNG, JPEG, or WebP image');
  }

  private assertUniqueIds(items: Array<{ id: string }>, label: string) {
    const ids = items.map(({ id }) => id.trim());
    if (ids.some((id) => !id) || new Set(ids).size !== ids.length) {
      throw new BadRequestException(`Each ${label} needs a unique ID`);
    }
  }

  private asRecords(value: Prisma.JsonValue): Array<Record<string, unknown>> {
    return Array.isArray(value)
      ? value.filter(
          (item): item is Prisma.JsonObject =>
            typeof item === 'object' && item !== null && !Array.isArray(item),
        )
      : [];
  }

  private asRecord(value: Prisma.JsonValue): Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? value
      : {};
  }
}
