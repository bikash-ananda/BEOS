# MITRA 1,000+ Electronics Catalogue

**Target:** at least 1,000 distinct, verified electronic components and engineering products.  
**Canonical branch:** `main`.

## Category allocation targets

These are planning targets, not current inventory counts. Do not display them as products until real records are imported and published.

| Category | Target |
|---|---:|
| Resistors, potentiometers and passive components | 100 |
| Capacitors, inductors, ferrites and filters | 90 |
| Diodes, LEDs, rectifiers and protection | 70 |
| Transistors, MOSFETs, IGBTs and power semiconductors | 90 |
| Analog, logic, interface, driver and power ICs | 160 |
| Sensors, transducers and measurement modules | 130 |
| Microcontrollers, SBCs and development boards | 100 |
| Wireless, networking, GPS and IoT modules | 70 |
| Motors, actuators, robotics and automation | 70 |
| Power supplies, batteries, chargers and solar | 55 |
| Connectors, cables, switches, relays and electromechanical | 35 |
| PCB, prototyping, test and engineering tools | 30 |
| **Total target** | **1,000** |

The catalogue may grow beyond 1,000. Avoid duplicate package variants unless they are genuinely distinct orderable MPNs.

## Product data quality gate

Every public product must have:
- Exact manufacturer and manufacturer part number (MPN).
- Product name and category.
- A direct HTTPS product image URL for the exact part, with image source name and official/source page URL.
- Technical specifications backed by a manufacturer datasheet or official product page.
- A datasheet URL where the manufacturer provides one.
- Source/licence status recorded accurately.
- A real selling price and currency entered by authorized catalogue/pricing staff before publication.
- Stock status derived from MITRA inventory or explicitly set to available-on-request/made-to-order. Distributor stock is not MITRA stock.

Do not invent a price, availability, specification, product image, manufacturer or MPN. A candidate may remain pending when a field cannot yet be verified.

## Storage and security boundary

- Public catalogue records (product names, descriptions, manufacturer/MPN, specifications, public price, datasheet links and publication state) belong in the dedicated Supabase catalogue database.
- Product image binaries belong in the Supabase Storage bucket `mitra-product-images`, not on the BEOS VPS.
- The BEOS VPS retains authentication, account/security data, private customer/order records, inventory movements and operational audit data. It may keep only the minimum product mapping/stock/order references needed by existing business workflows.
- Official manufacturer-hosted images may be linked directly only where terms and hotlinking permit it. MITRA-owned/authorized imagery should be stored in Supabase Storage.
- Never mirror product image bytes or public product descriptions into the VPS catalogue database.
- Never put Supabase service-role keys in the browser or commit them to Git. Candidate imports and catalogue writes use a protected local/server-side import environment. Public catalogue reads use the RLS-protected published-products policy.
- Apply `supabase/migrations/202612240001_mitra_catalogue.sql` in the dedicated Supabase project before running the importer.
- The migration creates a private candidate table, a public-products table with read-only published access, and a public-read/private-write product image bucket. It does not expose candidate rows to anonymous visitors.

## Bulk import workflow

The CSV/XLSX importer stores source candidates in Supabase `mitra_catalogue_candidates` and mirrors them into the existing BEOS `MasterPartCandidate` review queue. This makes imported records visible in the staff Manufacturer Master Library while keeping the Supabase catalogue as the external-source archive. It does not create live products, set prices, verify image rights or publish them.

1. Prepare a CSV or XLSX using `docs/catalogue/mitra-components-import-template.csv`.
2. Keep the header names exactly as shown. `specificationsJson` must be a JSON object in one cell.
3. Provide the exact product image URL and source product-page URL. Use HTTPS only.
4. Run dry validation first:

   ```bash
   pnpm --filter api catalogue:import -- /path/to/catalogue.csv
   ```

5. After applying the Supabase migration, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in a secure import environment, then explicitly apply:

   ```bash
   SUPABASE_URL=https://<project-ref>.supabase.co \
   SUPABASE_SERVICE_ROLE_KEY='<service-role-key>' \
   pnpm --filter api catalogue:import -- /path/to/catalogue.csv --apply
   ```

   Run this from a trusted machine or controlled secret environment. Do not paste the service-role key into chat, commit it, or put it in frontend build variables.

6. Review mirrored pending candidates in Admin → Products → Manufacturer master library. Verify manufacturer, MPN, specifications, image rights and source. Reject bad/duplicate records. Supabase remains the source-candidate archive; the BEOS review queue is the staff workflow.
7. Move verified records into `mitra_catalogue_products`. Authorized catalogue staff must enter the actual public selling price, currency, approved image source and verified stock status.
8. Set `is_published=true` only after product, image/source, price and technical data checks pass. The storefront must read only the RLS-protected published catalogue.

The importer stops on the first API error and reports how many candidates were accepted. Re-running is idempotent by normalized manufacturer and MPN. Existing VERIFIED, REJECTED and LINKED staff decisions are preserved; only PENDING staff records are refreshed. Supabase candidate rows remain protected by RLS with no anonymous/authenticated row policies; only the service-role key may write. Import in manageable batches (100–250 records) and inspect results between batches.

## Digi-Key KiCad Library candidate batch (2026-12-24)

The supplied `11files.zip` contains a `candidates.csv` with 1,073 rows, 1,073 distinct normalized manufacturer/MPN pairs, 131 manufacturer names and 15 categories. The archive also includes five SQL batches and an attribution notice.

This is a **candidate identity dataset, not 1,073 verified products**. Its source snapshot is dated 2022-02-02. The supplied specifications JSON contains library family, footprint, Digi-Key part number, source lifecycle status and snapshot date; it does not contain the full electrical ratings needed for product publication. Approximately half of the rows have no datasheet URL. The CSV contains no product images or prices.

The attribution notice identifies the extracted component identity data as CC BY-SA 4.0 from the Digi-Key KiCad Library at commit `d4bd68f42e6ccc474526811a853a03692e170b58`. Preserve the notice and share-alike licence when redistributing this derived dataset. The notice explicitly excludes linked datasheets and product pages from that licence. Do not treat a link or the dataset licence as permission to copy third-party images, datasheets or distributor descriptions.

The importer accepts this archive's snake_case CSV headers and JSON `specifications` field, permits missing image URLs, and supports a Supabase-only candidate import. Run a dry validation first:

```bash
pnpm --filter api catalogue:import -- /path/to/candidates.csv
```

Then run from a trusted machine with the Supabase project URL and service-role key supplied through a protected environment (never commit or paste the key):

```bash
SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY='<service-role-key>' \
pnpm --filter api catalogue:import -- /path/to/candidates.csv --apply --supabase-only
```

The Supabase-only mode writes candidates in batches of 100 and does not require the BEOS VPS database. Imported rows remain `PENDING`; they are not public products and do not count toward the 1,000 verified/published target. Do not bulk-promote them. Verify exact MPN, current manufacturer lifecycle, datasheet-backed electrical specifications, image rights and a real supplier/MITRA price before creating a published product.

## Data-source integration candidates

Use manufacturer and authorized-distributor sources to build the first 1,000 records:

- **Mouser Search API:** official product search API; the published API page describes up to 50 results per call and fields including manufacturer MPN, manufacturer name, availability, datasheet URL, description, image URL, category and pricing. API access and terms must be reviewed before syncing data.
- **DigiKey APIs:** official developer portal supports product search by part number, description, manufacturer or category. Register an application and use its sandbox before production access.
- **LCSC API:** official API supports category lists, manufacturer lists, keyword search and product details. LCSC states that free API access is requested through an application and is subject to approval.

Distributor availability and pricing are supplier-specific reference data, not MITRA stock or necessarily MITRA's selling price. Store source timestamps and source links. Confirm each provider's terms before reusing product text or image URLs; where reuse/hotlinking is not allowed, link to the source or use an approved MITRA-hosted image in Supabase Storage.

## Image URL rules

- Use a manufacturer/authorized distributor image only where reuse is permitted.
- Do not use search thumbnails, scraped marketplace images or unrelated lookalike images.
- Prefer MITRA-controlled Supabase Storage/CDN URLs for company-owned imagery.
- Do not fetch or proxy arbitrary user-supplied image URLs from the API; the browser loads permitted image URLs directly.
- If a source blocks hotlinking or prohibits reuse, obtain permission or use an approved company-hosted image instead.

## Public shop integration still required

The Supabase schema and importer are the catalogue data foundation. The current storefront still uses the existing BEOS public-products API, and the BEOS Product + inventory records remain authoritative for checkout. Before public products are switched to a Supabase-backed read model, implement and test:
- Supabase read-only client configuration using only the public anon key.
- Published-product search, category filters, pagination and detail lookup.
- Product ID mapping to BEOS order/stock records so cart and checkout continue to validate stock and price server-side.
- Supabase Storage image rendering with lazy loading and safe fallbacks.
- Product sitemap generation from published Supabase slugs.
- Tests proving private candidates and unpublished products are never exposed.

Do not claim that 1,000 products are live until this integration is deployed and at least 1,000 distinct, verified, priced, imaged records are published. Pending candidates do not count toward the public total.
