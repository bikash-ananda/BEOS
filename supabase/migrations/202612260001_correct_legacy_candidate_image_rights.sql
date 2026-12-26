-- Correct legacy candidate image-rights states before any catalogue review or publishing.
-- A product-facts source licence does not grant permission to reproduce a product image.
-- This migration only corrects image-rights metadata; it does not change image URLs,
-- candidate review states, product publication, stock, or prices.

update public.mitra_catalogue_candidates
set licence_status = case
  when nullif(btrim(image_url), '') is null then 'UNKNOWN'
  when licence_status in ('LINK_ONLY', 'RESTRICTED', 'REVIEW_REQUIRED') then licence_status
  when nullif(btrim(image_source_name), '') is null
    or nullif(btrim(image_source_url), '') is null then 'REVIEW_REQUIRED'
  else licence_status
end
where
  (nullif(btrim(image_url), '') is null and licence_status <> 'UNKNOWN')
  or (
    nullif(btrim(image_url), '') is not null
    and licence_status not in ('LINK_ONLY', 'RESTRICTED', 'REVIEW_REQUIRED')
    and (
      nullif(btrim(image_source_name), '') is null
      or nullif(btrim(image_source_url), '') is null
    )
  );
