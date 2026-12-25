-- Allow simple catalogue imports without pretending a source URL exists.
-- The public product table still requires verified source provenance at publication.
alter table public.mitra_catalogue_candidates
  alter column source_url drop not null;

alter table public.mitra_catalogue_candidates
  alter column source_provider set default 'MANUAL_IMPORT';
