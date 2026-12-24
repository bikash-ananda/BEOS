# Public catalogue read model

The storefront read model displays published Supabase catalogue metadata.
Verified records linked by `beos_product_id` and matching manufacturer/MPN use
the active, published BEOS product for live price and stock. Unlinked, unverified
directory records remain searchable and show source metadata, no image, no
price, and out-of-stock status. They cannot be purchased. Managers make a
record operational by reviewing and linking it to a BEOS product, then setting
real price and inventory in BEOS.

## Configuration

Production Compose enables `MITRA_CATALOGUE_READ_ENABLED` by default and sets
the public Supabase URL and publishable key. These values can be overridden in
the private production environment. No browser Supabase key is needed.

The reader caches published metadata for 15 seconds. Changes to publication in
Supabase can therefore take up to 15 seconds to appear. BEOS active and
publication state is checked on every request. Prices and stock are loaded
from BEOS for each requested page or detail. Errors in the enabled read path
are surfaced to the caller; turn the flag off to restore the original read
path if a release needs to be rolled back.

## Manager review queue

The Manufacturer master library includes an **Import pending Supabase
records** action for staff with `products.manage`. It copies only PENDING
candidate metadata to the private BEOS review queue. Repeated imports refresh
pending entries and preserve BEOS review decisions already made. Importing does
not verify, publish, price, link or stock a record. The action requires
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the API's private runtime
environment; the service-role key is never sent to the browser. If the key is
not configured, the admin action returns a configuration error and the public
catalogue remains available.

## Release checks

1. Confirm unverified directory records remain out of stock with no price.
2. Exercise category, search, specification filter, sorting, detail, sitemap,
   and source attribution against an unverified record.
3. Review and link a test record to an active, published BEOS product, then
   confirm its BEOS price and stock are shown and checkout revalidates them.
4. Unpublish a test record and confirm it disappears after the metadata cache
   expires.

The reader requests metadata in pages of 250 and joins operational IDs in
batches of 500. It currently supports up to 100,000 published records and
returns an error above that limit. Filtering and ordering take place over the
joined metadata, so performance should be measured with the live dataset
before enabling the flag.

## Supabase Free Plan reference

The Supabase billing guide currently lists 500 MB database size per project,
1 GB Storage, and 5 GB egress for the Free plan. Egress and Storage quotas are
organization-wide. The current image bucket has zero objects, and the
1,073 published directory entries have no image binaries. Monitor the live
project's usage before image uploads or higher traffic.

Check the [current Supabase billing guide](https://supabase.com/docs/guides/platform/billing-on-supabase)
before planning storage or traffic. Supabase can change plan quotas, and an
active project record by itself does not report the organization's billing
plan.
