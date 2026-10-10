import { Injectable, NotFoundException } from '@nestjs/common';
import { EnquiryStatus } from '@prisma/client';
import { createHmac } from 'node:crypto';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEnquiryDto, EnquiryListQueryDto } from './enquiry.dto';

const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

@Injectable()
export class EnquiriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Public intake. Always answers the same way so bots learn nothing. */
  async receive(input: CreateEnquiryDto, ip?: string, userAgent?: string) {
    if (input.website && input.website.trim() !== '') {
      return { received: true };
    }
    const email = input.email.trim().toLowerCase();
    const message = input.message.trim();

    const duplicate = await this.prisma.publicEnquiry.findFirst({
      where: {
        email,
        message,
        createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
      },
      select: { id: true },
    });
    if (duplicate) return { received: true };

    const created = await this.prisma.publicEnquiry.create({
      data: {
        name: input.name.trim(),
        email,
        company: input.company?.trim() || null,
        country: input.country.trim(),
        need: input.need.trim(),
        message,
        lang: input.lang ?? 'en',
        ipHash: ip ? this.hashIp(ip) : null,
        userAgent: userAgent?.slice(0, 300) ?? null,
      },
      select: { id: true },
    });
    await this.audit.record({
      action: 'enquiry.received',
      entityType: 'PublicEnquiry',
      entityId: created.id,
    });
    return { received: true };
  }

  async list(query: EnquiryListQueryDto) {
    const where = query.status ? { status: query.status } : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.publicEnquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        omit: { ipHash: true, userAgent: true },
      }),
      this.prisma.publicEnquiry.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  async setStatus(
    user: AuthenticatedUser,
    id: string,
    status: EnquiryStatus,
    ip?: string,
  ) {
    const existing = await this.prisma.publicEnquiry.findUnique({
      where: { id },
      select: { status: true },
    });
    if (!existing) throw new NotFoundException('Enquiry not found');
    const updated = await this.prisma.publicEnquiry.update({
      where: { id },
      data: { status },
      omit: { ipHash: true, userAgent: true },
    });
    await this.audit.record({
      action: 'enquiry.status_changed',
      entityType: 'PublicEnquiry',
      entityId: id,
      userId: user.id,
      ipAddress: ip,
      metadata: { from: existing.status, to: status },
    });
    return updated;
  }

  private hashIp(ip: string): string {
    const secret = process.env.AUTH_ACCESS_SECRET ?? 'enquiry-ip-salt';
    return createHmac('sha256', secret).update(ip).digest('hex').slice(0, 32);
  }
}
