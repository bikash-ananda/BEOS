-- Keep candidate rows private and the public products table read-only at both
-- the Postgres grant layer and the row-level security layer.
revoke all privileges on table public.mitra_catalogue_candidates
  from anon, authenticated;

revoke all privileges on table public.mitra_catalogue_products
  from anon, authenticated;

grant select on table public.mitra_catalogue_products
  to anon, authenticated;
