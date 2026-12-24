import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { isDeepStrictEqual } from 'node:util';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  cataloguePublishPayload,
  sendCatalogueChange,
} from './catalogue-sync-payload';

@Injectable()
export class CatalogueSyncService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async publishPayload(candidateId: string, timestamp: Date) {
    const candidate = await this.prisma.masterPartCandidate.findUnique({
      where: { id: candidateId },
      include: { linkedProduct: true },
    });
    if (!candidate?.linkedProduct)
      throw new NotFoundException('Linked candidate not found');
    try {
      return cataloguePublishPayload(
        candidate,
        candidate.linkedProduct,
        timestamp,
      );
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Invalid catalogue data',
      );
    }
  }

  private async enqueue(
    productId: string,
    candidateId: string | null,
    action: string,
    payload: Prisma.InputJsonValue | null,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.catalogueSyncJob.findUnique({
        where: { productId },
      });
      if (!existing) {
        return tx.catalogueSyncJob.create({
          data: {
            productId,
            candidateId,
            action,
            status: 'PENDING',
            ...(payload === null ? {} : { payload }),
          },
        });
      }
      if (
        existing.status === 'PROCESSING' &&
        existing.leaseUntil &&
        existing.leaseUntil > new Date()
      ) {
        throw new ConflictException(
          'Catalogue synchronization is already running',
        );
      }
      const changed = await tx.catalogueSyncJob.updateMany({
        where: {
          id: existing.id,
          status: existing.status,
          updatedAt: existing.updatedAt,
        },
        data: {
          candidateId,
          action,
          status: 'PENDING',
          lastError: null,
          leaseUntil: null,
          payload: payload === null ? Prisma.DbNull : payload,
        },
      });
      if (!changed.count)
        throw new ConflictException('Catalogue synchronization changed; retry');
      return tx.catalogueSyncJob.findUniqueOrThrow({
        where: { id: existing.id },
      });
    });
  }

  async publish(
    user: AuthenticatedUser,
    candidateId: string,
    approved: boolean,
    ip?: string,
  ) {
    if (!approved)
      throw new BadRequestException(
        'Technical review and publication approval are required',
      );
    const payload = await this.publishPayload(candidateId, new Date());
    await this.enqueue(
      payload.beos_product_id,
      candidateId,
      'PUBLISH',
      payload,
    );
    const result = await this.run(payload.beos_product_id);
    await this.audit.record({
      action: 'catalogue.publish_requested',
      entityType: 'Product',
      entityId: payload.beos_product_id,
      userId: user.id,
      ipAddress: ip,
      metadata: { candidateId, status: result.status },
    });
    return result;
  }

  async unpublishIfTracked(
    user: AuthenticatedUser,
    productId: string,
    ip?: string,
  ) {
    const existing = await this.prisma.catalogueSyncJob.findUnique({
      where: { productId },
    });
    if (!existing) return null;
    await this.enqueue(productId, existing.candidateId, 'UNPUBLISH', null);
    const result = await this.run(productId);
    await this.audit.record({
      action: 'catalogue.unpublish_requested',
      entityType: 'Product',
      entityId: productId,
      userId: user.id,
      ipAddress: ip,
      metadata: { status: result.status },
    });
    return result;
  }

  async retry(user: AuthenticatedUser, productId: string, ip?: string) {
    const result = await this.run(productId);
    await this.audit.record({
      action: 'catalogue.sync_retried',
      entityType: 'Product',
      entityId: productId,
      userId: user.id,
      ipAddress: ip,
      metadata: { status: result.status },
    });
    return result;
  }

  async list() {
    return this.prisma.catalogueSyncJob.findMany({
      select: {
        productId: true,
        candidateId: true,
        action: true,
        status: true,
        attempts: true,
        lastError: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
  }

  private async run(productId: string) {
    const now = new Date();
    const leaseUntil = new Date(now.getTime() + 60_000);
    const claimed = await this.prisma.catalogueSyncJob.updateMany({
      where: {
        productId,
        OR: [
          { status: { in: ['PENDING', 'FAILED'] } },
          { status: 'PROCESSING', leaseUntil: { lt: now } },
        ],
      },
      data: {
        status: 'PROCESSING',
        leaseUntil,
        attempts: { increment: 1 },
        lastError: null,
      },
    });
    const job = await this.prisma.catalogueSyncJob.findUnique({
      where: { productId },
    });
    if (!job)
      throw new NotFoundException('Catalogue synchronization job not found');
    if (!claimed.count) return { productId, status: job.status };
    let status = 'SYNCED';
    let lastError: string | null = null;
    try {
      if (job.action === 'PUBLISH') {
        const payload = job.payload as Prisma.JsonObject | null;
        if (
          !job.candidateId ||
          !payload ||
          typeof payload.verified_at !== 'string'
        ) {
          throw new Error('Publication needs a new review');
        }
        const current = await this.publishPayload(
          job.candidateId,
          new Date(payload.verified_at),
        );
        if (!isDeepStrictEqual(current, payload))
          throw new Error('Publication needs a new review');
      }
      await sendCatalogueChange(job.action, productId, job.payload);
    } catch {
      status = 'FAILED';
      lastError =
        'Synchronization failed or publication data changed. Review the record and retry.';
    }
    await this.prisma.catalogueSyncJob.updateMany({
      where: { productId, status: 'PROCESSING', leaseUntil },
      data: { status, lastError, leaseUntil: null },
    });
    return { productId, status, lastError };
  }
}
