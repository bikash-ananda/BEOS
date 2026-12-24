# Public catalogue read model

The default storefront continues to use BEOS products. The optional read model
combines published Supabase metadata with active, published BEOS products
matched by `beos_product_id` and manufacturer/MPN. Records without a verification
timestamp or matching operational identity are excluded. SKU, retail price,
currency, stock and reservations come from BEOS. Supabase commercial fields are
not used for checkout or availability.

## Configuration

Set `MITRA_CATALOGUE_READ_ENABLED=true` on the API only after verifying the
initial synchronization and storefront tests. It is disabled by default.
The API requires `SUPABASE_URL` and `SUPABASE_ANON_KEY` for this read path.
No browser configuration change is needed.

The reader caches published metadata for 15 seconds. Changes to publication in
Supabase can therefore take up to 15 seconds to appear. BEOS active and
publication state is checked on every request. Prices and stock are loaded
from BEOS for each requested page or detail. Errors in the enabled read path
are surfaced to the caller; turn the flag off to restore the original read
path if a release needs to be rolled back.

## Release checks

1. Verify the live schema and that the published table contains approved,
   mapped products. Check the counts against the BEOS active/published records.
2. Exercise category, search, specification filter, sorting, detail, datasheet,
   sitemap, cart and checkout against a representative mapped product.
3. Unpublish a test record and confirm it disappears after the metadata cache
   expires. Confirm an unmapped record is absent.
4. Confirm a BEOS price or stock change is reflected by the next read and by
   checkout revalidation.
5. Enable the flag only after these checks pass. Keep the previous release and
   flag configuration available for rollback.

The reader requests metadata in pages of 250 and joins operational IDs in
batches of 500. It currently supports up to 100,000 published records and
returns an error above that limit. Filtering and ordering take place over the
joined metadata, so performance should be measured with the live dataset
before enabling the flag.

## Supabase Free Plan reference

The Supabase billing guide currently lists 500 MB database size per project,
1 GB Storage, and 5 GB egress for the Free plan. Egress and Storage quotas are
organization-wide. The current image bucket has zero objects, and the
1,073 imported candidates have no image binaries. Monitor the live project's
usage before enabling broader publication or image uploads.

Check the [current Supabase billing guide](https://supabase.com/docs/guides/platform/billing-on-supabase)
before planning storage or traffic. Supabase can change plan quotas, and an
active project record by itself does not report the organization's billing
plan.
