-- Candidate image provenance is stored separately from the product-facts source.
-- Apply only to the dedicated MITRA public catalogue Supabase project.
alter table public.mitra_catalogue_candidates
  add column if not exists image_source_name text,
  add column if not exists image_source_url text;

alter table public.mitra_catalogue_candidates
  drop constraint if exists mitra_catalogue_candidates_licence_status_check;

alter table public.mitra_catalogue_candidates
  add constraint mitra_catalogue_candidates_licence_status_check
  check (licence_status in (
    'UNKNOWN',
    'REVIEW_REQUIRED',
    'LINK_ONLY',
    'APPROVED',
    'RESTRICTED'
  ));
