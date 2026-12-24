-- MITRA public catalogue foundation.
-- Run in the Supabase SQL Editor for the dedicated MITRA catalogue project.
-- Do not run against the private BEOS VPS database.

create extension if not exists pgcrypto;

create table if not exists public.mitra_catalogue_candidates (
  id uuid primary key default gen_random_uuid(),
  manufacturer text not null,
  manufacturer_normalized text not null,
  brand text,
  mpn text not null,
  mpn_normalized text not null,
  model text,
  name text not null,
  description text,
  category text not null,
  product_type text not null default 'Component',
  image_url text not null,
  datasheet_url text,
  specifications jsonb not null default '{}'::jsonb,
  source_provider text not null,
  source_record_id text,
  source_url text not null,
  licence_status text not null default 'UNKNOWN'
    check (licence_status in ('UNKNOWN', 'LINK_ONLY', 'APPROVED', 'RESTRICTED')),
  review_status text not null default 'PENDING'
    check (review_status in ('PENDING', 'VERIFIED', 'REJECTED', 'LINKED')),
  review_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (manufacturer_normalized, mpn_normalized)
);

create index if not exists mitra_candidates_review_category_idx
  on public.mitra_catalogue_candidates (review_status, category);

create table if not exists public.mitra_catalogue_products (
  id uuid primary key default gen_random_uuid(),
  beos_product_id text unique,
  sku text unique,
  slug text not null unique,
  manufacturer text not null,
  brand text,
  mpn text not null,
  model text,
  name text not null,
  description text,
  category text not null,
  product_type text not null default 'Component',
  image_url text not null,
  image_source_name text not null,
  image_source_url text not null,
  image_licence_status text not null
    check (image_licence_status in ('APPROVED', 'LINK_ONLY')),
  datasheet_url text,
  specifications jsonb not null default '{}'::jsonb,
  unit_price numeric(14,2) not null check (unit_price >= 0),
  currency text not null default 'NPR'
    check (currency in ('NPR', 'USD', 'EUR', 'INR')),
  stock_status text not null default 'available_on_request'
    check (stock_status in ('in_stock', 'out_of_stock', 'available_on_request', 'made_to_order')),
  is_published boolean not null default false,
  source_provider text not null,
  source_url text not null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (manufacturer, mpn)
);

create index if not exists mitra_products_published_category_idx
  on public.mitra_catalogue_products (is_published, category);

create index if not exists mitra_products_search_idx
  on public.mitra_catalogue_products using gin (
    to_tsvector('simple', coalesce(name, '') || ' ' ||
      coalesce(manufacturer, '') || ' ' || coalesce(mpn, '') || ' ' ||
      coalesce(category, ''))
  );

alter table public.mitra_catalogue_candidates enable row level security;
alter table public.mitra_catalogue_products enable row level security;

-- Public visitors may read published catalogue entries only.
drop policy if exists "Public can read published MITRA products"
  on public.mitra_catalogue_products;
create policy "Public can read published MITRA products"
  on public.mitra_catalogue_products
  for select
  to anon, authenticated
  using (is_published = true);

-- Intentionally create no anon/authenticated policies on candidates.
-- Candidate writes/reviews are performed only by trusted server-side jobs
-- using the Supabase service-role key. Never expose that key in frontend code.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'mitra-product-images',
  'mitra-product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public image reads only. No browser upload/update/delete policies are created.
drop policy if exists "Public can read MITRA product images" on storage.objects;
create policy "Public can read MITRA product images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'mitra-product-images');

