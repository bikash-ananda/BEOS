import type { Prisma } from '@prisma/client';

export function publicProductSelect() {
  return {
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
  } satisfies Prisma.ProductSelect;
}

export type PublicProductRecord = Prisma.ProductGetPayload<{
  select: ReturnType<typeof publicProductSelect>;
}>;
