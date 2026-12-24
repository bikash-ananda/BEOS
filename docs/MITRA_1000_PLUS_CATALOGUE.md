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

A candidate must have:
- Exact manufacturer and manufacturer part number (MPN).
- Product name and category.
- A direct HTTPS product image URL for the exact part, with its official/source page URL and source name.
- Technical specifications backed by a manufacturer datasheet or official product page.
- A datasheet URL where the manufacturer provides one.
- Source/licence status recorded accurately.
- A real selling price and currency entered by authorized catalogue/pricing staff before publication.
- Stock status derived from inventory, not guessed or copied from a distributor feed.

Do not invent a price, availability, specification, product image, manufacturer or MPN. A candidate may remain pending when a field cannot yet be verified. Distributor stock is not MITRA stock.

## Storage boundary

- Public catalogue records (product names, descriptions, manufacturer/MPN, specifications, public price, datasheet links and publication state) belong in the dedicated Supabase catalogue database.
- Product image binaries belong in the Supabase Storage bucket `mitra-product-images`, not on the BEOS VPS.
- The BEOS VPS retains authentication, account/security data, private customer/order records, inventory movements and operational audit data. It may keep only the minimum product mapping/stock/order references needed by existing business workflows.
- Official manufacturer-hosted images may be linked directly only where terms and hotlinking permit it. MITRA-owned/authorized imagery should be stored in Supabase Storage.
- Never mirror product image bytes or public product descriptions into the VPS catalogue database.
- Never put Supabase service-role keys in the browser or commit them to Git. Candidate imports and catalogue writes use a protected server-side/controlled import environment. Public catalogue reads use the RLS-protected published-products policy.
- Apply `supabase/migrations/202612240001_mitra_catalogue.sql` in the dedicated Supabase project before running the importer.

## Bulk import workflow

A bulk CSV/XLSX importer now submits records to the existing Master Part Library as **PENDING** candidates. It does not create live products, set prices, verify licences, link records or publish them.

1. Prepare a CSV or XLSX using `docs/catalogue/mitra-components-import-template.csv`.
2. Keep the header names exactly as shown. `specificationsJson` must be a JSON object in one cell.
3. Provide exact image URL and source product-page URL. Use HTTPS only.
4. Run a dry validation first:

   ```bash
   pnpm --filter api catalogue:import -- /path/to/catalogue.csv
   ```

5. After review, set `BEOS_API_URL` and a short-lived staff token with `products.manage` permission, then explicitly apply:

   ```bash
   BEOS_API_URL=https://<api-host> \
   BEOS_CATALOGUE_IMPORT_TOKEN='<short-lived-token>' \
   pnpm --filter api catalogue:import -- /path/to/catalogue.csv --apply
   ```

6. Review pending candidates in Master Part Library. Verify manufacturer, MPN, specifications, image rights and source. Reject bad/duplicate records.
7. Link verified candidates to Products. Authorized staff must enter the actual public selling price and currency and configure inventory.
8. Publish only after the image/source and product data checks pass.

The importer stops on the first API error and reports how many candidates were accepted. Re-running is safe against manufacturer+MPN duplicates because the Master Part Library upserts by normalized manufacturer and MPN; already linked records are protected from overwrite. Import in manageable batches (100–250 records) and inspect results between batches.

## Image URL rules

- Use a manufacturer/authorized distributor image only where reuse is permitted.
- Do not use search thumbnails, scraped marketplace images or unrelated lookalike images.
- Prefer a MITRA-controlled Supabase Storage/CDN URL for company-owned imagery.
- Do not fetch or proxy arbitrary user-supplied image URLs from the API; the browser loads the image directly.
- If a source blocks hotlinking or prohibits reuse, obtain permission or use an approved company-hosted image instead.

## Acceptance and reporting

Track counts separately:
- Imported candidates (pending review).
- Verified candidates.
- Rejected candidates.
- Linked product records.
- Published products with valid image and source.
- Published products with verified price.
- Published products with current stock status.

The public 1,000+ target is achieved only when at least 1,000 distinct records are verified, priced, imaged and published in Supabase. Pending candidates do not count toward the public total.
