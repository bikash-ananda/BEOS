import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

type ImageFile = { buffer: Buffer; mimetype: string; size: number };

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const BUCKET = 'mitra-product-images';

function detectImage(buffer: Buffer): { mime: string; extension: string } | null {
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) return { mime: 'image/png', extension: 'png' };
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  ) return { mime: 'image/jpeg', extension: 'jpg' };
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) return { mime: 'image/webp', extension: 'webp' };
  return null;
}

@Injectable()
export class ProductImageUploadService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async upload(
    user: AuthenticatedUser,
    candidateId: string,
    file: ImageFile | undefined,
    sourceName: string,
    sourceUrl: string,
    ip?: string,
  ) {
    if (!file?.buffer?.length) throw new BadRequestException('Choose an image file');
    if (file.size > MAX_IMAGE_BYTES) {
      throw new BadRequestException('Product images must be 5 MB or smaller');
    }
    const detected = detectImage(file.buffer);
    if (!detected || detected.mime !== file.mimetype) {
      throw new BadRequestException('Only valid JPEG, PNG and WebP images are accepted');
    }
    const name = typeof sourceName === 'string' ? sourceName.trim() : '';
    if (name.length < 2 || name.length > 180) {
      throw new BadRequestException('Image source name is required');
    }
    let source: URL;
    try { source = new URL(typeof sourceUrl === 'string' ? sourceUrl : ''); } catch {
      throw new BadRequestException('A valid image source page URL is required');
    }
    if (source.protocol !== 'https:') {
      throw new BadRequestException('Image source page must use HTTPS');
    }

    const candidate = await this.prisma.masterPartCandidate.findUnique({
      where: { id: candidateId },
      select: { id: true, manufacturer: true, mpn: true, verificationStatus: true },
    });
    if (!candidate) throw new NotFoundException('Master part candidate not found');

    const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !key) {
      throw new ServiceUnavailableException('Supabase Storage is not configured on the API server');
    }

    const safePart = (value: string) =>
      value.normalize('NFKD').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'part';
    const objectPath = `${safePart(candidate.manufacturer)}/${safePart(candidate.mpn)}/${randomUUID()}.${detected.extension}`;
    const endpoint = `${base}/storage/v1/object/${BUCKET}/${objectPath.split('/').map(encodeURIComponent).join('/')}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        'content-type': detected.mime,
        'cache-control': '31536000',
        'x-upsert': 'false',
      },
      body: new Uint8Array(file.buffer),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new ServiceUnavailableException(
        detail.includes('Bucket not found')
          ? 'Supabase product image bucket is missing'
          : 'Image upload to Supabase Storage failed',
      );
    }

    const imageUrl = `${base}/storage/v1/object/public/${BUCKET}/${objectPath.split('/').map(encodeURIComponent).join('/')}`;
    let updated;
    try {
      updated = await this.prisma.masterPartCandidate.update({
        where: { id: candidateId },
        data: {
          imageUrl,
          imageSourceName: name,
          imageSourceUrl: source.toString(),
          licenceStatus: 'REVIEW_REQUIRED',
        },
        select: { id: true, imageUrl: true, imageSourceName: true, imageSourceUrl: true, licenceStatus: true },
      });
    } catch (error) {
      // Avoid leaving an unreferenced public object when the metadata write fails.
      await fetch(endpoint, {
        method: 'DELETE',
        headers: { apikey: key, authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(10_000),
      }).catch(() => undefined);
      throw error;
    }
    await this.audit.record({
      action: 'product.master_part_image_uploaded',
      entityType: 'MasterPartCandidate',
      entityId: candidateId,
      userId: user.id,
      ipAddress: ip,
      metadata: { mimeType: detected.mime, sizeBytes: file.size, licenceStatus: 'REVIEW_REQUIRED' },
    });
    return updated;
  }
}
