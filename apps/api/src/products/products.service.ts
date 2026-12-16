import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { validateProductSpecifications } from './product-specifications';
import {
  CreateProductDto,
  ProductListQueryDto,
  UpdateProductDto,
} from './dto/product.dto';

type PublicStockSnapshot = {
  productType: string;
  reorderLevel: number;
  stocks?: Array<{ quantity: number }>;
  reservations?: Array<{ quantity: number }>;
};

function publicStockAvailability(product: PublicStockSnapshot) {
  if (product.productType === 'Service' || product.productType === 'Software') {
    return { stockStatus: 'not_stocked' as const };
  }
  const onHand = (product.stocks ?? []).reduce(
    (total, stock) => total + stock.quantity,
    0,
  );
  const reserved = (product.reservations ?? []).reduce(
    (total, reservation) => total + reservation.quantity,
    0,
  );
  const availableQuantity = Math.max(0, onHand - reserved);
  return {
    stockStatus:
      availableQuantity === 0
        ? ('out_of_stock' as const)
        : availableQuantity <= product.reorderLevel
          ? ('low_stock' as const)
          : ('in_stock' as const),
  };
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(query: ProductListQueryDto) {
    const search = query.search?.trim();
    const where: Prisma.ProductWhereInput = {
      ...(query.category ? { category: query.category } : {}),
      ...(search
        ? {
            OR: [
              { sku: { contains: search, mode: 'insensitive' } },
              { name: { contains: search, mode: 'insensitive' } },
              { nameNe: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { descriptionNe: { contains: search, mode: 'insensitive' } },
              { categoryNe: { contains: search, mode: 'insensitive' } },
              { brand: { contains: search, mode: 'insensitive' } },
              { manufacturer: { contains: search, mode: 'insensitive' } },
              { model: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: {
          stocks: {
            select: {
              quantity: true,
              warehouse: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  async get(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        stocks: {
          select: {
            quantity: true,
            warehouse: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(user: AuthenticatedUser, input: CreateProductDto, ip?: string) {
    if (input.specifications) {
      validateProductSpecifications(input.category, input.specifications);
    }
    try {
      const product = await this.prisma.product.create({
        data: {
          ...input,
          sku: input.sku.trim().toUpperCase(),
          name: input.name.trim(),
          nameNe: input.nameNe?.trim() || undefined,
          descriptionNe: input.descriptionNe?.trim() || undefined,
          category: input.category.trim(),
          categoryNe: input.categoryNe?.trim() || undefined,
          slug: this.makeSlug(input.slug ?? input.name, input.sku),
          currency: input.currency ?? 'NPR',
          productType: input.productType ?? 'Component',
          specifications: input.specifications as
            Prisma.InputJsonValue | undefined,
        },
      });
      await this.audit.record({
        action: 'product.created',
        entityType: 'Product',
        entityId: product.id,
        userId: user.id,
        ipAddress: ip,
        metadata: { sku: product.sku, name: product.name },
      });
      return product;
    } catch (error) {
      this.rethrowConflict(error);
    }
  }

  async update(
    user: AuthenticatedUser,
    id: string,
    input: UpdateProductDto,
    ip?: string,
  ) {
    const existing = await this.get(id);
    if (input.specifications) {
      validateProductSpecifications(
        input.category ?? existing.category,
        input.specifications,
      );
    }
    const { specifications, ...fields } = input;
    const imageSourceChanged =
      (input.imageUrl !== undefined &&
        input.imageUrl !== existing.imageUrl) ||
      (input.imageSourceName !== undefined &&
        input.imageSourceName !== existing.imageSourceName) ||
      (input.imageSourceUrl !== undefined &&
        input.imageSourceUrl !== existing.imageSourceUrl) ||
      (input.imageAttribution !== undefined &&
        input.imageAttribution !== existing.imageAttribution);
    try {
      const product = await this.prisma.product.update({
        where: { id },
        data: {
          ...fields,
          ...(imageSourceChanged
            ? { imageSourceVerifiedAt: null, isPublished: false }
            : {}),
          ...(input.sku ? { sku: input.sku.trim().toUpperCase() } : {}),
          ...(input.name ? { name: input.name.trim() } : {}),
          ...(input.nameNe !== undefined
            ? { nameNe: input.nameNe.trim() || null }
            : {}),
          ...(input.descriptionNe !== undefined
            ? { descriptionNe: input.descriptionNe.trim() || null }
            : {}),
          ...(input.category ? { category: input.category.trim() } : {}),
          ...(input.categoryNe !== undefined
            ? { categoryNe: input.categoryNe.trim() || null }
            : {}),
          ...(input.slug
            ? { slug: this.makeSlug(input.slug, input.sku ?? id) }
            : {}),
          ...(specifications !== undefined
            ? { specifications: specifications as Prisma.InputJsonValue }
            : {}),
        },
      });
      await this.audit.record({
        action: 'product.updated',
        entityType: 'Product',
        entityId: id,
        userId: user.id,
        ipAddress: ip,
        metadata: { fields: Object.keys(input) },
      });
      return product;
    } catch (error) {
      this.rethrowConflict(error);
    }
  }

  async setPublished(
    user: AuthenticatedUser,
    id: string,
    isPublished: boolean,
    ip?: string,
  ) {
    const existing = await this.get(id);
    if (
      isPublished &&
      existing.imageUrl &&
      (!existing.imageSourceName || !existing.imageSourceUrl)
    ) {
      throw new ConflictException(
        'Add the image source name and official product/source page URL before publishing this product',
      );
    }
    const product = await this.prisma.product.update({
      where: { id },
      data: {
        isPublished,
        ...(isPublished && existing.imageUrl
          ? { imageSourceVerifiedAt: new Date() }
          : {}),
      },
    });
    await this.audit.record({
      action: isPublished ? 'product.published' : 'product.unpublished',
      entityType: 'Product',
      entityId: id,
      userId: user.id,
      ipAddress: ip,
    });
    return product;
  }

  async publicList(query: ProductListQueryDto) {
    const search = query.search?.trim();
    const filters: Prisma.ProductWhereInput[] = [];
    if (query.category) {
      filters.push({
        OR: [{ category: query.category }, { categoryNe: query.category }],
      });
    }
    if (search) {
      filters.push({
        OR: [
          { sku: { contains: search, mode: 'insensitive' } },
          { name: { contains: search, mode: 'insensitive' } },
          { nameNe: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { descriptionNe: { contains: search, mode: 'insensitive' } },
          { category: { contains: search, mode: 'insensitive' } },
          { categoryNe: { contains: search, mode: 'insensitive' } },
          { brand: { contains: search, mode: 'insensitive' } },
          { model: { contains: search, mode: 'insensitive' } },
        ],
      });
    }
    const where: Prisma.ProductWhereInput = {
      isActive: true,
      isPublished: true,
      ...(filters.length ? { AND: filters } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        select: {
          id: true,
          sku: true,
          name: true,
          nameNe: true,
          slug: true,
          description: true,
          descriptionNe: true,
          category: true,
          categoryNe: true,
          productType: true,
          brand: true,
          manufacturer: true,
          model: true,
          mpn: true,
          origin: true,
          imageUrl: true,
          imageSourceName: true,
          imageSourceUrl: true,
          imageAttribution: true,
          specifications: true,
          unitPrice: true,
          currency: true,
          warrantyMonths: true,
          reorderLevel: true,
          stocks: {
            where: { warehouse: { isActive: true } },
            select: { quantity: true },
          },
          reservations: {
            where: {
              status: 'ACTIVE',
              OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
              warehouse: { isActive: true },
            },
            select: { quantity: true },
          },
          updatedAt: true,
        },
        orderBy: { updatedAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.product.count({ where }),
    ]);
    const localizedItems = items.map(
      ({
        nameNe,
        descriptionNe,
        categoryNe,
        stocks,
        reservations,
        reorderLevel,
        ...product
      }) => ({
        ...product,
        ...publicStockAvailability({
          productType: product.productType,
          reorderLevel,
          stocks,
          reservations,
        }),
        name: query.lang === 'ne' ? nameNe || product.name : product.name,
        description:
          query.lang === 'ne'
            ? descriptionNe || product.description
            : product.description,
        category:
          query.lang === 'ne'
            ? categoryNe || product.category
            : product.category,
      }),
    );
    return {
      items: localizedItems,
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async publicGet(slug: string, lang: 'en' | 'ne' = 'en') {
    const product = await this.prisma.product.findFirst({
      where: { slug, isActive: true, isPublished: true },
      select: {
        id: true,
        sku: true,
        name: true,
        nameNe: true,
        slug: true,
        description: true,
        descriptionNe: true,
        category: true,
        categoryNe: true,
        productType: true,
        brand: true,
        manufacturer: true,
        model: true,
        mpn: true,
        origin: true,
        imageUrl: true,
        imageSourceName: true,
        imageSourceUrl: true,
        imageAttribution: true,
        specifications: true,
        unitPrice: true,
        currency: true,
        warrantyMonths: true,
        reorderLevel: true,
        stocks: {
          where: { warehouse: { isActive: true } },
          select: { quantity: true },
        },
        reservations: {
          where: {
            status: 'ACTIVE',
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            warehouse: { isActive: true },
          },
          select: { quantity: true },
        },
        updatedAt: true,
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    const {
      nameNe,
      descriptionNe,
      categoryNe,
      stocks,
      reservations,
      reorderLevel,
      ...publicProduct
    } = product;
    return {
      ...publicProduct,
      ...publicStockAvailability({
        productType: publicProduct.productType,
        reorderLevel,
        stocks,
        reservations,
      }),
      name: lang === 'ne' ? nameNe || publicProduct.name : publicProduct.name,
      description:
        lang === 'ne'
          ? descriptionNe || publicProduct.description
          : publicProduct.description,
      category:
        lang === 'ne'
          ? categoryNe || publicProduct.category
          : publicProduct.category,
    };
  }

  private makeSlug(value: string, suffix: string) {
    const base = value
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 140);
    const tail = suffix
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 24);
    return [base || 'product', tail].filter(Boolean).join('-').slice(0, 180);
  }

  private rethrowConflict(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'A product with this SKU or slug already exists',
      );
    }
    throw error;
  }
}
