-- Allow unverified candidate records to retain source links without copying images.
-- Allow quote-only products; an absent unit_price must render as Request a Quote.
alter table public.mitra_catalogue_candidates
  alter column image_url drop not null;

alter table public.mitra_catalogue_products
  alter column unit_price drop not null,
  alter column image_url drop not null,
  alter column image_source_name drop not null,
  alter column image_source_url drop not null,
  alter column image_licence_status drop not null;

alter table public.mitra_catalogue_products
  drop constraint if exists mitra_products_image_provenance_check;

alter table public.mitra_catalogue_products
  add constraint mitra_products_image_provenance_check check (
    image_url is null or (
      image_source_name is not null
      and image_source_url is not null
      and image_licence_status is not null
    )
  );
