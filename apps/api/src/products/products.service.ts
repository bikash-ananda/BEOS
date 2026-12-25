import {
  BadRequestException,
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
  catalogueIdentityMatches,
  catalogueReaderFromEnvironment,
  mergeCatalogueMetadata,
  type CatalogueMetadata,
} from './public-catalogue-reader';
import {
  publicProductSelect,
  type PublicProductRecord,
} from './public-product-view';
import {
  matchesSpecification,
  specificationFilterValues,
} from './public-specification-filter';
import { validateProductSpecifications } from './product-specifications';
import {
  localizedPublicCategories,
  publicProductOrder,
  publicProductSearch,
} from './public-product-search';
import {
  ReviewMasterPartCandidateDto,
  UpsertMasterPartCandidateDto,
  MasterPartCandidateListQueryDto,
} from './dto/master-part-candidate.dto';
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
        : ('in_stock' as const),
  };
}

@Injectable()
export class ProductsService {
  private readonly catalogueReader = catalogueReaderFromEnvironment();
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(user: AuthenticatedUser, query: ProductListQueryDto) {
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
              { mpn: { contains: search, mode: 'insensitive' } },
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
    return {
      items: items.map((item) => this.redactCostPrice(item, user)),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async get(id: string, user?: AuthenticatedUser) {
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
    return user ? this.redactCostPrice(product, user) : product;
  }

  async create(user: AuthenticatedUser, input: CreateProductDto, ip?: string) {
    if (
      input.costPrice !== undefined &&
      !user.permissions.includes('accounting.write')
    ) {
      throw new ForbiddenException(
        'Accounting write permission is required to set product cost price',
      );
    }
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
          costPrice: input.costPrice ?? null,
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
      return this.redactCostPrice(product, user);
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
    if (
      input.costPrice !== undefined &&
      !user.permissions.includes('accounting.write')
    ) {
      throw new ForbiddenException(
        'Accounting write permission is required to change product cost price',
      );
    }
    const existing = await this.get(id);
    if (input.specifications) {
      validateProductSpecifications(
        input.category ?? existing.category,
        input.specifications,
      );
    }
    const { specifications, ...fields } = input;
    const imageSourceChanged =
      (input.imageUrl !== undefined && input.imageUrl !== existing.imageUrl) ||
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
      return this.redactCostPrice(product, user);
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
    return this.redactCostPrice(product, user);
  }

  async setActive(
    user: AuthenticatedUser,
    id: string,
    isActive: boolean,
    ip?: string,
  ) {
    await this.get(id);
    const product = await this.prisma.product.update({
      where: { id },
      data: {
        isActive,
        ...(isActive ? {} : { isPublished: false }),
      },
    });
    await this.audit.record({
      action: isActive ? 'product.activated' : 'product.deactivated',
      entityType: 'Product',
      entityId: id,
      userId: user.id,
      ipAddress: ip,
      metadata: { isActive, unpublishedOnDeactivation: !isActive },
    });
    return this.redactCostPrice(product, user);
  }

  async publicList(query: ProductListQueryDto) {
    if (Boolean(query.specKey) !== Boolean(query.specValue)) {
      throw new BadRequestException('Provide both specKey and specValue');
    }
    if (this.catalogueReader) return this.publicCatalogueList(query);
    const search = query.search?.trim();
    const filters: Prisma.ProductWhereInput[] = [];
    if (query.category) {
      filters.push({
        OR: [{ category: query.category }, { categoryNe: query.category }],
      });
    }
    if (search) {
      filters.push(publicProductSearch(search));
    }
    if (query.specKey && query.specValue) {
      filters.push({
        OR: specificationFilterValues(query.specValue).map((value) => ({
          specifications: { path: [query.specKey!], equals: value },
        })),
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
        select: publicProductSelect(),
        orderBy: publicProductOrder(query.sort),
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.product.count({ where }),
    ]);
    const localizedItems = items.map((item) =>
      this.serializePublicProduct(item, query.lang),
    );
    return {
      items: localizedItems,
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  private serializePublicProduct(
    product: PublicProductRecord,
    lang?: 'en' | 'ne',
  ) {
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

  private async catalogueEntries() {
    const rows = await this.catalogueReader!.published();
    const mapped = rows;
    const linked = rows.filter((row) => Boolean(row.beos_product_id));
    const products: Array<{
      id: string;
      sku: string;
      manufacturer: string | null;
      mpn: string | null;
      updatedAt: Date;
    }> = [];
    for (let offset = 0; offset < linked.length; offset += 500) {
      const ids = linked
        .slice(offset, offset + 500)
        .map((row) => row.beos_product_id!);
      products.push(
        ...(await this.prisma.product.findMany({
          where: { id: { in: ids }, isActive: true, isPublished: true },
          select: {
            id: true,
            sku: true,
            manufacturer: true,
            mpn: true,
            updatedAt: true,
          },
        })),
      );
    }
    const byId = new Map(products.map((product) => [product.id, product]));
    return mapped
      .map((metadata) => {
        if (!metadata.beos_product_id) {
          return {
            metadata,
            product: {
              id: metadata.id,
              sku: metadata.mpn,
              manufacturer: metadata.manufacturer,
              mpn: metadata.mpn,
              updatedAt: new Date(metadata.updated_at),
            },
          };
        }
        const product = byId.get(metadata.beos_product_id);
        return product && catalogueIdentityMatches(product, metadata)
          ? { metadata, product }
          : null;
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }

  private async publicCatalogueList(query: ProductListQueryDto) {
    const search = query.search?.trim().toLocaleLowerCase();
    const entries = (await this.catalogueEntries()).filter(
      ({ metadata, product }) => {
        if (query.category && metadata.category !== query.category)
          return false;
        if (
          query.specKey &&
          query.specValue &&
          !matchesSpecification(
            metadata.specifications,
            query.specKey,
            query.specValue,
          )
        )
          return false;
        return (
          !search ||
          [
            metadata.name,
            metadata.manufacturer,
            metadata.mpn,
            metadata.model,
            metadata.brand,
            metadata.description,
            metadata.category,
            product.sku,
          ].some((value) => value?.toLocaleLowerCase().includes(search))
        );
      },
    );
    entries.sort((a, b) => {
      if (query.sort === 'name_asc' || query.sort === 'name_desc') {
        const order = a.metadata.name.localeCompare(
          b.metadata.name,
          query.lang ?? 'en',
        );
        return (
          (query.sort === 'name_desc' ? -order : order) ||
          a.product.id.localeCompare(b.product.id)
        );
      }
      return (
        Date.parse(b.metadata.updated_at) - Date.parse(a.metadata.updated_at) ||
        a.product.id.localeCompare(b.product.id)
      );
    });
    const total = entries.length;
    const page = entries.slice(
      (query.page - 1) * query.limit,
      query.page * query.limit,
    );
    const products = page.length
      ? await this.prisma.product.findMany({
          where: {
            id: {
              in: page
                .filter(({ metadata }) => metadata.beos_product_id)
                .map(({ metadata }) => metadata.beos_product_id!),
            },
            isActive: true,
            isPublished: true,
          },
          select: publicProductSelect(),
        })
      : [];
    const byId = new Map(products.map((product) => [product.id, product]));
    const items: Array<Record<string, unknown>> = [];
    for (const { metadata, product } of page) {
      if (!metadata.beos_product_id) {
        items.push(this.serializeCatalogueOnly(metadata, query.lang));
        continue;
      }
      const live = byId.get(product.id);
      if (live && catalogueIdentityMatches(live, metadata))
        items.push(
          mergeCatalogueMetadata(
            this.serializePublicProduct(live, query.lang),
            metadata,
          ),
        );
    }
    return { items, total, page: query.page, limit: query.limit };
  }

  private serializeCatalogueOnly(
    metadata: CatalogueMetadata,
    _lang?: 'en' | 'ne',
  ): Record<string, unknown> {
    void _lang;
    return {
      id: metadata.id,
      sku: metadata.mpn,
      name: metadata.name,
      slug: metadata.slug,
      description: metadata.description,
      category: metadata.category,
      productType: metadata.product_type,
      brand: metadata.brand,
      manufacturer: metadata.manufacturer,
      model: metadata.model,
      mpn: metadata.mpn,
      origin: null,
      imageUrl:
        metadata.image_licence_status === 'APPROVED'
          ? metadata.image_url
          : null,
      imageAttribution:
        metadata.image_licence_status === 'APPROVED'
          ? metadata.image_source_name
          : null,
      datasheetUrl: metadata.datasheet_url,
      documentsSlug: '',
      specifications: metadata.specifications,
      unitPrice: metadata.unit_price,
      currency: metadata.currency,
      warrantyMonths: null,
      // A catalogue-only record has no linked inventory ledger. Do not claim it is out of stock.
      stockStatus: 'not_stocked' as const,
      availableQuantity: 0,
      reservedQuantity: 0,
      verificationStatus: metadata.verified_at ? 'verified' : 'unverified',
      sourceProvider: metadata.source_provider,
      sourceUrl: metadata.source_url,
      updatedAt: new Date(metadata.updated_at),
    };
  }

  async publicSitemap() {
    if (this.catalogueReader) {
      return (await this.catalogueEntries())
        .map(({ metadata, product }) => ({
          slug: metadata.slug,
          updatedAt: new Date(
            Math.max(
              product.updatedAt.getTime(),
              Date.parse(metadata.updated_at),
            ),
          ),
        }))
        .sort((a, b) => a.slug.localeCompare(b.slug));
    }
    return this.prisma.product.findMany({
      where: { isActive: true, isPublished: true },
      select: { slug: true, updatedAt: true },
      orderBy: { slug: 'asc' },
    });
  }

  async publicCategories(lang: 'en' | 'ne' = 'en') {
    if (this.catalogueReader) {
      return Array.from(
        new Set(
          (await this.catalogueEntries()).map(
            ({ metadata }) => metadata.category,
          ),
        ),
      ).sort((a, b) => a.localeCompare(b, lang));
    }
    const rows = await this.prisma.product.groupBy({
      by: ['category', 'categoryNe'],
      where: { isActive: true, isPublished: true },
    });
    return localizedPublicCategories(rows, lang);
  }

  async publicGet(slug: string, lang: 'en' | 'ne' = 'en') {
    let metadata: CatalogueMetadata | undefined;
    if (this.catalogueReader) {
      metadata = (await this.catalogueReader.published()).find(
        (row) => row.slug === slug,
      );
      if (!metadata) throw new NotFoundException('Product not found');
      if (!metadata.beos_product_id)
        return this.serializeCatalogueOnly(metadata, lang);
    }
    const product = await this.prisma.product.findFirst({
      where: {
        ...(metadata ? { id: metadata.beos_product_id! } : { slug }),
        isActive: true,
        isPublished: true,
      },
      select: publicProductSelect(),
    });
    if (
      !product ||
      (metadata && !catalogueIdentityMatches(product, metadata))
    ) {
      throw new NotFoundException('Product not found');
    }
    const result = this.serializePublicProduct(product, lang);
    return metadata ? mergeCatalogueMetadata(result, metadata) : result;
  }

  async upsertMasterPartCandidate(
    user: AuthenticatedUser,
    input: UpsertMasterPartCandidateDto,
    ip?: string,
  ) {
    const normalize = (value: string) =>
      value.trim().toLocaleUpperCase().replace(/\s+/g, '');
    const manufacturerNormalized = normalize(input.manufacturer);
    const mpnNormalized = normalize(input.mpn);
    const uniqueKey = {
      manufacturerNormalized_mpnNormalized: {
        manufacturerNormalized,
        mpnNormalized,
      },
    };
    const existing = await this.prisma.masterPartCandidate.findUnique({
      where: uniqueKey,
    });
    if (existing?.verificationStatus === 'LINKED') {
      throw new ConflictException(
        'This master part is already linked; create a reviewed revision rather than overwriting linked catalogue data',
      );
    }
    const { specifications, ...candidateInput } = input;
    const parsedSpecifications: unknown =
      specifications === undefined
        ? undefined
        : JSON.parse(JSON.stringify(specifications));
    const jsonSpecifications =
      parsedSpecifications !== null &&
      typeof parsedSpecifications === 'object' &&
      !Array.isArray(parsedSpecifications)
        ? (parsedSpecifications as Prisma.InputJsonObject)
        : undefined;
    const candidate = await this.prisma.masterPartCandidate.upsert({
      where: uniqueKey,
      create: {
        ...candidateInput,
        manufacturer: input.manufacturer.trim(),
        manufacturerNormalized,
        mpn: input.mpn.trim(),
        mpnNormalized,
        name: input.name.trim(),
        category: input.category.trim(),
        productType: input.productType ?? 'Component',
        sourceProvider: input.sourceProvider.trim(),
        licenceStatus: input.licenceStatus ?? 'UNKNOWN',
        verificationStatus: 'PENDING',
        ...(jsonSpecifications !== undefined
          ? { specifications: jsonSpecifications }
          : {}),
      },
      update: {
        ...(input.brand !== undefined ? { brand: input.brand } : {}),
        ...(input.model !== undefined ? { model: input.model } : {}),
        name: input.name.trim(),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        category: input.category.trim(),
        productType: input.productType ?? 'Component',
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.imageSourceName !== undefined
          ? { imageSourceName: input.imageSourceName }
          : {}),
        ...(input.imageSourceUrl !== undefined
          ? { imageSourceUrl: input.imageSourceUrl }
          : {}),
        ...(input.datasheetUrl !== undefined
          ? { datasheetUrl: input.datasheetUrl }
          : {}),
        ...(input.specifications !== undefined
          ? {
              specifications: input.specifications as Prisma.InputJsonObject,
            }
          : {}),
        sourceProvider: input.sourceProvider.trim(),
        ...(input.sourceRecordId !== undefined
          ? { sourceRecordId: input.sourceRecordId }
          : {}),
        ...(input.sourceUrl !== undefined
          ? { sourceUrl: input.sourceUrl }
          : {}),
        licenceStatus: input.licenceStatus ?? 'UNKNOWN',
        verificationStatus: 'PENDING',
        reviewNotes: null,
      },
    });
    await this.audit.record({
      action: existing
        ? 'product.master_part_refreshed'
        : 'product.master_part_imported',
      entityType: 'MasterPartCandidate',
      entityId: candidate.id,
      userId: user.id,
      ipAddress: ip,
      metadata: {
        manufacturer: candidate.manufacturer,
        mpn: candidate.mpn,
        provider: candidate.sourceProvider,
      },
    });
    return {
      id: candidate.id,
      verificationStatus: candidate.verificationStatus,
    };
  }

  async reviewMasterPartCandidate(
    user: AuthenticatedUser,
    candidateId: string,
    input: ReviewMasterPartCandidateDto,
    ip?: string,
  ) {
    const existing = await this.prisma.masterPartCandidate.findUnique({
      where: { id: candidateId },
    });
    if (!existing) {
      throw new NotFoundException('Master part candidate not found');
    }
    if (existing.verificationStatus === 'LINKED') {
      throw new ConflictException(
        'Linked master part candidates cannot be re-reviewed in place',
      );
    }
    const candidate = await this.prisma.masterPartCandidate.update({
      where: { id: candidateId },
      data: {
        verificationStatus: input.status,
        reviewNotes: input.reviewNotes?.trim() || null,
      },
      select: { id: true, verificationStatus: true, reviewNotes: true },
    });
    await this.audit.record({
      action:
        input.status === 'VERIFIED'
          ? 'product.master_part_verified'
          : 'product.master_part_rejected',
      entityType: 'MasterPartCandidate',
      entityId: candidateId,
      userId: user.id,
      ipAddress: ip,
      metadata: { status: input.status },
    });
    return candidate;
  }

  async listMasterPartCandidates(query: MasterPartCandidateListQueryDto) {
    const search = query.search?.trim();
    const where: Prisma.MasterPartCandidateWhereInput = {
      ...(query.category
        ? { category: { contains: query.category, mode: 'insensitive' } }
        : {}),
      ...(query.manufacturer
        ? {
            manufacturer: {
              contains: query.manufacturer,
              mode: 'insensitive',
            },
          }
        : {}),
      ...(query.provider
        ? {
            sourceProvider: {
              contains: query.provider,
              mode: 'insensitive',
            },
          }
        : {}),
      ...(query.status
        ? { verificationStatus: query.status }
        : {
            verificationStatus: { in: ['PENDING', 'VERIFIED', 'LINKED'] },
          }),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { manufacturer: { contains: search, mode: 'insensitive' } },
              { brand: { contains: search, mode: 'insensitive' } },
              { mpn: { contains: search, mode: 'insensitive' } },
              { model: { contains: search, mode: 'insensitive' } },
              { category: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.masterPartCandidate.findMany({
        where,
        select: {
          id: true,
          manufacturer: true,
          brand: true,
          mpn: true,
          model: true,
          name: true,
          description: true,
          category: true,
          productType: true,
          imageUrl: true,
          imageSourceName: true,
          imageSourceUrl: true,
          datasheetUrl: true,
          specifications: true,
          sourceProvider: true,
          sourceRecordId: true,
          sourceUrl: true,
          licenceStatus: true,
          verificationStatus: true,
          reviewNotes: true,
          linkedProductId: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ manufacturer: 'asc' }, { mpn: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.masterPartCandidate.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  async linkMasterPartCandidate(
    user: AuthenticatedUser,
    candidateId: string,
    productId: string,
    ip?: string,
  ) {
    const candidate = await this.prisma.masterPartCandidate.findUnique({
      where: { id: candidateId },
    });
    if (!candidate) {
      throw new NotFoundException('Master part candidate not found');
    }
    if (candidate.verificationStatus !== 'VERIFIED') {
      throw new ConflictException(
        'Only verified master part candidates can be linked',
      );
    }
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException('Product not found');
    if (candidate.linkedProductId && candidate.linkedProductId !== productId) {
      throw new ConflictException(
        'This master part is already linked to another product',
      );
    }
    const normalize = (value: string) =>
      value.trim().toLocaleLowerCase().replace(/\s+/g, '');
    if (product.mpn && normalize(product.mpn) !== normalize(candidate.mpn)) {
      throw new ConflictException(
        'The selected product has a different MPN; variant mismatch prevented',
      );
    }
    if (
      product.manufacturer &&
      normalize(product.manufacturer) !== normalize(candidate.manufacturer)
    ) {
      throw new ConflictException(
        'The selected product has a different manufacturer',
      );
    }

    const imageAllowed =
      candidate.licenceStatus === 'APPROVED' &&
      !!candidate.imageUrl &&
      !!candidate.imageSourceName &&
      !!candidate.imageSourceUrl;
    const updateData: Prisma.ProductUpdateInput = {
      ...(product.manufacturer ? {} : { manufacturer: candidate.manufacturer }),
      ...(product.brand || !candidate.brand ? {} : { brand: candidate.brand }),
      ...(product.mpn ? {} : { mpn: candidate.mpn }),
      ...(product.model || !candidate.model ? {} : { model: candidate.model }),
      ...(product.description || !candidate.description
        ? {}
        : { description: candidate.description }),
      ...(product.imageUrl || !imageAllowed
        ? {}
        : {
            imageUrl: candidate.imageUrl,
            imageSourceName: candidate.imageSourceName,
            imageSourceUrl: candidate.imageSourceUrl,
            imageSourceVerifiedAt: null,
            isPublished: false,
          }),
      ...(product.specifications
        ? {}
        : candidate.specifications
          ? { specifications: candidate.specifications }
          : {}),
    };

    await this.prisma.$transaction(async (tx) => {
      await tx.product.update({ where: { id: productId }, data: updateData });
      await tx.masterPartCandidate.update({
        where: { id: candidateId },
        data: { linkedProductId: productId, verificationStatus: 'LINKED' },
      });
    });
    await this.audit.record({
      action: 'product.master_part_linked',
      entityType: 'MasterPartCandidate',
      entityId: candidateId,
      userId: user.id,
      ipAddress: ip,
      metadata: {
        productId,
        manufacturer: candidate.manufacturer,
        mpn: candidate.mpn,
      },
    });
    return {
      candidateId,
      productId,
      imageApplied: imageAllowed && !product.imageUrl,
    };
  }

  private redactCostPrice<T extends { costPrice?: unknown }>(
    product: T,
    user: AuthenticatedUser,
  ) {
    if (user.permissions.includes('accounting.read')) return product;
    const safeProduct = { ...product };
    delete safeProduct.costPrice;
    return safeProduct;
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
