export function publicProductSearch(search: string) {
  const contains = { contains: search, mode: 'insensitive' as const };
  return {
    OR: [
      { sku: contains },
      { name: contains },
      { nameNe: contains },
      { description: contains },
      { descriptionNe: contains },
      { category: contains },
      { categoryNe: contains },
      { brand: contains },
      { manufacturer: contains },
      { model: contains },
      { mpn: contains },
    ],
  };
}
