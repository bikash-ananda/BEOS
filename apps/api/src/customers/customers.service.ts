import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCustomerDto,
  CustomerListQueryDto,
  UpdateCustomerDto,
} from './dto/customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(query: CustomerListQueryDto) {
    const search = query.search?.trim();
    const where: Prisma.CustomerWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
              { city: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.customer.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.customer.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  async get(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: { orders: { orderBy: { createdAt: 'desc' }, take: 10 } },
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async create(user: AuthenticatedUser, input: CreateCustomerDto, ip?: string) {
    if (input.status && !user.permissions.includes('customers.manage')) {
      throw new ForbiddenException(
        'Customer status changes require customers.manage',
      );
    }
    try {
      const customer = await this.prisma.customer.create({
        data: {
          ...input,
          email: input.email.trim().toLowerCase(),
          name: input.name.trim(),
          status: input.status ?? 'Active',
        },
      });
      await this.audit.record({
        action: 'customer.created',
        entityType: 'Customer',
        entityId: customer.id,
        userId: user.id,
        ipAddress: ip,
        metadata: { name: customer.name },
      });
      return customer;
    } catch (error) {
      this.rethrowConflict(error);
    }
  }

  async update(
    user: AuthenticatedUser,
    id: string,
    input: UpdateCustomerDto,
    ip?: string,
  ) {
    if (input.status && !user.permissions.includes('customers.manage')) {
      throw new ForbiddenException(
        'Customer status changes require customers.manage',
      );
    }
    await this.get(id);
    try {
      const customer = await this.prisma.customer.update({
        where: { id },
        data: {
          ...input,
          ...(input.email ? { email: input.email.trim().toLowerCase() } : {}),
          ...(input.name ? { name: input.name.trim() } : {}),
        },
      });
      await this.audit.record({
        action: 'customer.updated',
        entityType: 'Customer',
        entityId: id,
        userId: user.id,
        ipAddress: ip,
        metadata: { fields: Object.keys(input) },
      });
      return customer;
    } catch (error) {
      this.rethrowConflict(error);
    }
  }

  async setStatus(
    user: AuthenticatedUser,
    id: string,
    status: 'Inactive' | 'Blocked' | 'Active',
    ip?: string,
  ) {
    if (!user.permissions.includes('customers.manage')) {
      throw new ForbiddenException(
        'Customer status changes require customers.manage',
      );
    }
    await this.get(id);
    const customer = await this.prisma.customer.update({
      where: { id },
      data: { status },
    });
    await this.audit.record({
      action: `customer.${status.toLowerCase()}`,
      entityType: 'Customer',
      entityId: id,
      userId: user.id,
      ipAddress: ip,
    });
    return customer;
  }

  private rethrowConflict(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('A customer with this email already exists');
    }
    throw error;
  }
}
