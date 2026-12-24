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

export function publicProductOrder(sort?: 'recent' | 'name_asc' | 'name_desc') {
  if (sort === 'name_asc')
    return [{ name: 'asc' as const }, { id: 'asc' as const }];
  if (sort === 'name_desc')
    return [{ name: 'desc' as const }, { id: 'asc' as const }];
  return [{ updatedAt: 'desc' as const }, { id: 'asc' as const }];
}

export function localizedPublicCategories(
  rows: Array<{ category: string; categoryNe: string | null }>,
  lang: 'en' | 'ne',
) {
  return Array.from(
    new Set(
      rows.map((row) =>
        lang === 'ne' ? row.categoryNe || row.category : row.category,
      ),
    ),
  ).sort((a, b) => a.localeCompare(b, lang));
}
