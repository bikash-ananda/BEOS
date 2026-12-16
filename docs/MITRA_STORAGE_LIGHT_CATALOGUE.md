# MITRA Electronics — Storage-Light Product Catalogue and Public Stock Design

**Decision date:** 2026-12-16  
**Canonical branch:** `main`  
**Status:** Design decision; implementation and production changes pending.

## 1. Non-negotiable storage principle

MITRA must not become an image/file archive on the production VPS. Keep the server footprint small and store only the operational data the business needs.

- Product photos: use HTTPS image URLs hosted by the official manufacturer/brand or an explicitly authorized source. The MITRA database stores the URL and provenance metadata only; it does not download or copy the image.
- Company-manufactured product photos: use a company-approved image URL hosted on an existing company website or external object/CDN service, not the BEOS VPS upload volume.
- Datasheets, manuals, pinouts, wiring diagrams and firmware: prefer official manufacturer/brand-hosted documents and store links/metadata, not binary copies on the VPS.
- Do not scrape search-result thumbnails, hotlink arbitrary marketplace images, or use unofficial images without source and usage-right review.
- Do not proxy external images through the BEOS API or Next.js server; that would make the VPS an image relay/cache and could reintroduce bandwidth/storage load.
- No automatic image mirroring, local thumbnail generation, bulk product-image download or image scraping jobs.
- Do not delete existing uploaded files or volumes as part of this change. Existing data must be inventoried and retained until a separately approved retention decision.

The database still needs small records for product name, SKU, manufacturer, MPN, price, specifications, external image/document URLs, stock balances, orders and audit/ledger history. “No image storage” does not mean “no database records”.

## 2. Findings in the current main branch

Audit baseline: `ad2f49e3211f5b7417cfe3703743e67713e18283`.

### Product photos

- The existing Product model already has nullable `imageUrl`.
- Product create/update DTOs already accept `imageUrl` as a string.
- The public product API returns `imageUrl` but not `costPrice`, supplier records or stock warehouse details.
- The storefront product grid already renders `imageUrl` with a browser `img` element and lazy loading.
- Product detail currently displays a generic Package icon rather than the actual `imageUrl`; this should be corrected to render the same external product image, with a safe fallback.
- The current DTO does not validate that `imageUrl` is HTTPS or from an approved source. Add URL validation and source provenance before publishing externally supplied images.
- Current ProductDocument records require a local FileRecord. Product-document downloads stream files from local storage. This is incompatible with a strict “official external link first” policy unless external resources are modelled separately.

### Local file storage footprint

- Production Compose mounts a persistent `beos_uploads` volume at `/data/uploads`.
- The API currently uses `LocalFileStorageService`; workspace uploads and product documents are physically stored on the VPS volume.
- Default file limits in the environment schema are 10 MiB per file, 1 GiB per user and 10 GiB total. These are ceilings, not a target quota or proof of current disk usage.
- The company files feature and private product-document workflow currently use this local storage. Do not upload manufacturer images or public catalog images through this path.
- For the requested storage-light catalogue, external manufacturer/brand image and document links should be the normal workflow. Retain local upload only for exceptional, necessary internal business documents under explicit limits and retention rules.

### Public stock

- Product has relations to Stock and StockReservation; Stock has quantity per warehouse.
- The inventory service already computes on-hand, active reserved and available quantity for internal reorder alerts.
- Public catalogue list/detail currently do not return stock availability. The public DTO intentionally excludes internal stock rows and warehouse details.
- Therefore customers cannot currently see verified stock status from the public catalogue. This is a real feature gap, not a UI-only issue.

## 3. Official external image workflow

For each physical product:

1. Identify the exact manufacturer/brand, model and Manufacturer Part Number (MPN).
2. Open the official manufacturer or authorized brand product page.
3. Confirm the image depicts the exact product/revision, not a visually similar model.
4. Obtain the direct HTTPS image asset URL from the official page/CDN, subject to the site's terms and image-use permission.
5. Record the official product-page/source URL, source name, and verification date with the image URL. Where required, record attribution or licence.
6. Test the image URL from an ordinary browser, check that it returns a usable image content type, and confirm it does not require login, cookies or a short-lived signed URL.
7. Save only the URL and small provenance fields in the Product record. Do not download the image to the VPS.
8. Render with lazy loading, responsive sizing, descriptive alt text and a neutral fallback when the remote image fails.
9. Recheck broken URLs during catalogue maintenance; never silently replace an official image with an unrelated image.

For company-manufactured/assembled products, use an approved image on the existing company website or a separate external image/CDN provider controlled by the company. Do not point to temporary staff devices, private cloud shares, expiring links or the BEOS upload volume.

A manufacturer product-page URL is not automatically a direct image URL. The direct asset URL and source/product-page URL are distinct pieces of information. Some manufacturers block hotlinking or disallow reuse; in that case do not bypass their restrictions. Use an authorized source or a company-approved externally hosted image.

## 4. Minimal data model direction

Avoid building a large media-management system for the first release.

### Image metadata

Reuse `Product.imageUrl` for the direct HTTPS image asset. Add only the minimum provenance fields needed to maintain trust, such as source/product-page URL, source name, and verification timestamp. If a later image gallery is justified, introduce a small ProductMedia relation containing URLs and metadata only—never binary blobs.

Validate:
- HTTPS only in production.
- URL length and parseability.
- Approved host/source policy; do not permit arbitrary protocols such as `file:`, `javascript:` or private network URLs.
- No server-side fetch of user-supplied image URLs. Browser rendering must not turn the API into an SSRF proxy.
- Image source and image alt text are required before publication when a product image is supplied.
- A broken image must not break the product page.

### External product documents

Do not force an external datasheet into the existing local `FileRecord` relation. Add a separate, small external-resource relation for product links with:
- product ID;
- resource type (datasheet, manual, pinout, wiring, firmware, library, sample code, other);
- English/Nepali title and locale;
- HTTPS URL;
- source name/source page URL;
- public flag and sort order;
- last-verified timestamp.

The existing local ProductDocument/FileRecord path remains for exceptional company-owned documents only. The public API must expose only explicitly published external resources and public local documents. Never expose private workspace files.

## 5. Public stock display rules

Public stock must be computed from inventory records, not a manually typed product description.

For each active, published, stock-tracked physical product:

`onHand = sum(quantity across active sellable warehouses)`

`reserved = sum(active, unexpired reservations across those warehouses)`

`available = max(0, onHand - reserved)`

- Exclude inactive warehouses.
- Exclude purchase-order quantities that have not yet been received.
- Do not expose warehouse IDs, warehouse names, internal stock movements, supplier, cost price, reserved order references or staff notes.
- Expired reservations must not reduce available quantity.
- Use a consistent transaction/read strategy so the public count is not assembled from contradictory snapshots.
- Checkout/order reservation remains the authoritative final stock check; the public display is informational and can change between page view and checkout.

### Customer-facing statuses

Recommended display:
- `In stock — 12 pcs` where public exact quantity is enabled and verified.
- `In stock` where quantity should remain private.
- `Low stock` below a configurable public threshold.
- `Out of stock` when available quantity is zero.
- `Pre-order / Back-order` only when the business explicitly enables it and states a credible lead time.
- `Made to order` for company-manufactured goods not held as ready stock.
- `Request a quotation` for services, custom builds and products whose price/availability requires review.

Recommended default: show exact available quantity for ordinary components only if management wants it public; otherwise show status bands. Never show negative quantities or unreceived purchase orders as stock. The Admin product settings should control whether a product is stock-tracked and whether exact quantity is public.

Non-stock items (engineering services, custom design, made-to-order projects, digital resources) must not display “0 stock”; they need their own availability mode.

## 6. Storage and bandwidth controls

- Product images are external browser-loaded assets; use `loading="lazy"`, explicit width/height or aspect-ratio boxes, and a local neutral placeholder (small static UI asset already in the app, not a product photo archive).
- Do not use an image proxy or server-side image optimization that downloads/caches remote images onto the VPS.
- Keep image dimensions reasonable at the source. Prefer manufacturer-provided thumbnails or responsive CDN variants when officially offered.
- Use bounded page sizes and pagination; do not return all catalogue records or image metadata in one request.
- Do not persist remote image bytes in PostgreSQL, Redis, logs, build artifacts or container layers.
- Do not add local image uploads to the product editor. The editor should accept URL + source metadata.
- If company-owned images later require resizing, use an external image/CDN provider or an authorized off-server workflow; do not process and retain a local library on the VPS.
- Review the existing uploads volume and actual VPS disk usage before changing quotas. Lowering a configured quota does not clean up existing files.
- Set an explicit smaller operational file quota only after the legitimate internal-document use cases are inventoried. Keep uploads for essential private files only, with retention/cleanup rules and audit.

## 7. Required implementation and acceptance tests

1. Product editor accepts an official external image URL and provenance fields; rejects invalid/non-HTTPS URLs.
2. Public list and product detail render the actual remote image, lazy-load it, provide alt text, and gracefully fall back on network/404/hotlink failure.
3. No image binary is written to `beos_uploads`, PostgreSQL, container image or server cache when a product image is added.
4. Product detail renders published official external datasheet/manual links; private resources remain inaccessible.
5. Public stock endpoint returns only availability status/optional available count, with no cost, supplier, warehouse or movement details.
6. Stock calculation tests cover multiple warehouses, reservations, expired reservations, inactive warehouses, zero stock, unreceived PO exclusion and non-stock products.
7. Checkout revalidates and reserves stock safely; concurrent orders cannot oversell.
8. Public API never returns costPrice, supplier data, warehouse identifiers, internal reservations or private file metadata.
9. Browser tests verify remote image failure fallback and Nepali/English labels.
10. Storage tests verify that image URL creation does not call FileStorage.write and does not increase local upload usage.

## 8. Rollout order

1. Complete the existing Phase 1 catalogue gate; do not add duplicate Product or Stock models.
2. Add external image provenance and external product-resource links.
3. Fix product detail image rendering and safe fallback; keep product photos off the VPS.
4. Add a read-only, privacy-safe public stock summary based on existing Stock and StockReservation records.
5. Add staff stock-tracking/availability controls and verify Inventory UI/workflows.
6. Complete host-separated corporate/shop/admin experiences and their security tests.
7. Only then prepare the authorized DNS/Caddy/production deployment.
8. Do not announce live online sales until pricing, tax, delivery, payment, stock allocation, invoice and end-to-end UAT are all verified.

## 9. Current evidence and limitations

- Main branch already stores product image URL as a string; the storefront grid already uses that URL directly in the browser.
- Product detail still uses a generic icon and needs the image rendering fix.
- Public product endpoints do not yet return stock status or available quantity.
- Inventory Stock and StockReservation data already exist and the internal reorder alert service calculates availability, so public stock can be added without a second inventory ledger.
- Local file storage is enabled for workspace/product documents through the persistent `beos_uploads` volume; it must not be used for product photos under this decision.
- No server disk-usage inspection or live volume cleanup was performed as part of this code/repository audit. Do not claim that the current server is empty or below a target capacity.
