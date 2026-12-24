-- Publish pending source records as a browse-only directory. Keep them
-- explicitly unverified, unlinked, unpriced, and out of stock until a manager
-- reviews and links a real BEOS product.
insert into public.mitra_catalogue_products (
  beos_product_id,
  sku,
  slug,
  manufacturer,
  brand,
  mpn,
  model,
  name,
  description,
  category,
  product_type,
  image_url,
  datasheet_url,
  specifications,
  unit_price,
  currency,
  stock_status,
  is_published,
  source_provider,
  source_url,
  verified_at
)
select
  null,
  null,
  lower(regexp_replace(regexp_replace(c.manufacturer, '[^a-zA-Z0-9]+', '-', 'g'), '(^-+|-+$)', '', 'g'))
    || '-'
    || lower(regexp_replace(regexp_replace(c.mpn, '[^a-zA-Z0-9]+', '-', 'g'), '(^-+|-+$)', '', 'g'))
    || '-'
    || left(c.id::text, 8),
  c.manufacturer,
  c.brand,
  c.mpn,
  c.model,
  c.name,
  c.description,
  c.category,
  c.product_type,
  null,
  c.datasheet_url,
  c.specifications,
  null,
  'NPR',
  'out_of_stock',
  true,
  c.source_provider,
  c.source_url,
  null
from public.mitra_catalogue_candidates c
where c.review_status = 'PENDING'
on conflict (slug) do nothing;
