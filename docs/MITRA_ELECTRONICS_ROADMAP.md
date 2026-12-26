# Mitra Electronics E-commerce — Approved Product Decisions and Delivery Roadmap

**Repository:** `bikash-ananda/BEOS`  
**Target branch:** `main`  
**Product:** Mitra Electronics, operated by Bikash Engineering Pvt. Ltd.  
**Decision date:** 2026-12-13  
**Status:** Approved scope; Phase 1 execution baseline  
**Scope guide:** [MITRA_ELECTRONICS_GUIDE.md](MITRA_ELECTRONICS_GUIDE.md) — read this before implementation.

## 1. Approved decisions

- **Store model:** company-owned, single-vendor store. Only Bikash Engineering manages and publishes products. Supplier records are internal procurement data, not seller accounts.
- **Languages:** Nepali and English. English (`en`) and Nepali (`ne`) are the initial supported customer-facing languages. Existing site language infrastructure already supports both.
- **Approved service lines:**
  1. Ready-made Electronics Projects
  2. Idea to Real Hardware / Custom Development
  3. Company Manufacturing Products
  4. PCB Design and Assembly
  5. Education and Research Kits
  6. Industrial Automation Solutions
- **Customer segments:** hobbyists, students, engineering colleges, robotics clubs, research institutions, businesses, and industrial customers.
- **Geographic rollout:** Nepal-first. International sales, currency, export, customs, and tax workflows remain disabled until separately reviewed.
- **Architecture:** extend the existing BEOS Next.js + NestJS + PostgreSQL + Prisma modular monolith. No separate storefront backend, microservices, or new database.
- **Repository workflow:** work directly on `main`; do not create branches or PRs. Do not deploy to production or perform destructive database actions without explicit authorization.

## 2. Product scope

### 2.1 Electronics catalogue

The catalogue must support:
- Components: resistors, capacitors, diodes, transistors, MOSFETs, ICs, microcontrollers, ESP32/Arduino/Raspberry Pi boards, sensors, motors, motor drivers, relays, power supplies, batteries, connectors, tools, and test instruments.
- Modules and assemblies: sensor modules, controller boards, IoT gateways, power-electronics modules, assembled PCBs, and company-built modules.
- Ready-made projects and kits: robotics, IoT, smart agriculture, home automation, educational kits, and R&D kits.
- Company-manufactured devices: IoT controllers, industrial electronics, smart-agriculture devices, and custom hardware.
- Service listings: PCB design/assembly, custom development, prototyping, engineering consultation, and industrial automation.

Each product should support a suitable subset of SKU, category, product type, brand, manufacturer, model, MPN, origin, technical specifications, unit, currency, warranty, images, datasheets, manuals, compatibility, lifecycle status, and publication state. Do not force irrelevant fields onto every category.

### 2.2 Technical data quality

Technical specifications must be structured and category-aware, not merely marketing text. Examples:
- Resistor: resistance, tolerance, power rating, package.
- MOSFET: channel type, drain-source voltage, continuous current, RDS(on), package.
- Sensor: measurement range, accuracy, supply voltage, interface.
- ESP32 board: module/chip, flash, RAM where applicable, Wi-Fi/Bluetooth capability, board revision, connector/pinout references.

Datasheets, pinouts, wiring diagrams, manuals, firmware, libraries, sample code, and compatibility notes must use controlled file access. Never expose internal cost, supplier terms, or margin in public responses.

### 2.3 Idea-to-real-hardware workflow

Customer journey:
1. Submit idea and intended use.
2. Capture requirements, constraints, quantity, budget range, and timeline.
3. Engineering review and clarification.
4. Prepare estimate/quotation and delivery milestones.
5. Obtain customer approval.
6. Design circuit/PCB/mechanical integration and firmware.
7. Prototype, test, and record engineering validation.
8. Manufacture/assemble, quality-check, and deliver.
9. Provide documentation, warranty, and support.

A customer project workspace should expose only that customer's approved project records, milestones, messages, quotations, and deliverables. Internal engineering notes, costs, supplier records, and company tasks remain staff-only.

## 3. Architecture and domain boundaries

Reuse existing BEOS capabilities where verified:
- Employee identity, RBAC, audit, notifications, files, customers, enquiries, products, quotations, accounting, and public website.
- Existing Product, Stock, StockMovement, Customer, Order, OrderItem, OrderPayment, Quotation, and QuotationItem schema records must be audited before extension. Do not create duplicate customer or accounting ledgers.
- Existing public product endpoints under `/api/v1/catalogue/products` and internal product endpoints under `/api/v1/products` are the starting point; inspect their DTOs, response exposure, authorization, and tests before adding fields.

New or expanded bounded domains, introduced incrementally:
- Catalogue: product identity, localized content, specifications, categories, variants, media/documents, lifecycle, price visibility.
- Inventory/procurement: supplier records, purchase orders, receiving, stock ledger, reservations, warehouses, serial/batch tracking.
- Commerce: cart, checkout, order lifecycle, payment attempts, refunds, invoices, fulfilment.
- Customer engineering: idea requests, requirements, engineering review, quotations, project milestones, customer deliverables.
- Manufacturing: BOM versions, work orders, material consumption, assembly, QC, finished goods, costing.
- Support: warranty, returns, repair, and technical support.
- AI assistance: retrieval over approved product/datasheet content, BOM guidance, enquiry triage, and internal recommendations with human validation.

Customer authentication and customer-owned data must be separated from employee workspace access. Reuse shared security primitives only where safe; never grant customers employee workspace permissions. Server authorization is authoritative.

## 4. Delivery roadmap

### Phase 0 — Audit and safe baseline
- Inspect current product, customer, quotation, accounting, files, RBAC, website language, routes, migrations, and test coverage.
- Classify every capability as working, partial, schema-only, orphaned, or missing.
- Verify public catalogue fields cannot leak cost price, internal stock location, supplier data, or staff-only files.
- Reproduce CI/build/test baseline and document migration safety.
- **Exit:** evidence-based gap register; no duplicate Product/Customer/Accounting implementation.

### Phase 1 — Catalogue foundations (current phase)
- Confirm canonical product types and category taxonomy for the six approved service lines.
- Extend the existing Product model only where a real gap is proven: localized Nepali/English title and description, category-aware technical specification validation, product origin/source classification, lifecycle/publication controls, tax classification, unit of measure, and product document/media relations.
- Preserve current SKU, slug, brand, manufacturer, model, MPN, price, currency, warranty, and specification data.
- Define public-safe DTOs separately from staff DTOs; public API must never return cost price or internal fields.
- Add category/specification metadata so users can filter by electrical and mechanical properties.
- Provide staff catalogue workflows for draft, review, publish, unpublish, deactivate, and discontinue with audit history.
- Provide public bilingual catalogue browsing, search, category filters, product detail, datasheet/manual access, and accurate empty/error states.
- **Exit:** staff can manage real bilingual products; public visitors can discover only active/published products; API/UI tests prove access and data redaction.

### Phase 2 — Inventory and supplier procurement
- Internal supplier profiles and supplier-product references; no seller portal.
- Warehouses/locations, stock ledger, reservations, available/incoming/damaged quantities, receiving, transfers, adjustments, reorder alerts, and concurrency-safe allocation.
- Batch/serial tracking where the product requires it.
- **Exit:** stock is traceable from immutable movements; overselling is prevented; procurement receiving reconciles.

### Phase 3 — Customer, RFQ, and quotation workflow
- Customer contacts, organization details, addresses, B2B segments, enquiry history.
- Bulk RFQ, technical enquiry, custom project request, quotation versions, approvals, validity, alternatives, lead time, terms, and attachments.
- Convert accepted quotations into orders without re-entry.
- **Exit:** enquiry-to-approved-quotation workflow is complete and audited.

### Phase 4 — Storefront, customer account, cart, and checkout
- Responsive bilingual storefront, product comparison, saved items, cart, customer account, addresses, order history.
- Server-side price, tax, discount, shipping, and stock calculation; support guest checkout only after abuse and privacy review.
- Distinguish in-stock, backorder, made-to-order, RFQ-only, and discontinued items.
- **Exit:** real customer can submit a valid order or RFQ end-to-end.

### Phase 5 — Nepal payments, invoicing, and delivery
- Provider adapter design for bank transfer, cash on delivery where operationally supported, and eligible Nepal payment gateways (eSewa, Khalti, Fonepay only after merchant onboarding and technical verification).
- Verify provider callbacks server-side; idempotency, reconciliation, failure handling, refunds, and audit.
- Reuse existing accounting/invoice records; do not create parallel ledgers.
- Shipping zones, courier tracking, pickup, dispatch, partial fulfilment, and delivery confirmation.
- **Exit:** order, payment, invoice, stock, and fulfilment states reconcile.

### Phase 6 — Idea-to-real-hardware customer workspace
- Customer idea submission, requirements capture, engineering triage, clarification, quotation, approval, project workspace, milestones, deliverables, and customer-visible status.
- Reuse BEOS projects/tasks/files/notifications where access boundaries support customer isolation; otherwise add explicit customer-safe project relations.
- **Exit:** customer can track an approved custom hardware engagement without seeing internal records.

### Phase 7 — Manufacturing and PCB operations
- Versioned BOMs, approved substitutions, work orders, material reservation/consumption, PCB assembly steps, labour/overhead costing, quality checks, rework, and finished-goods stock.
- Link production output to catalogue SKUs and customer projects.
- **Exit:** manufacturing traceability from BOM to finished item and QC result.

### Phase 8 — Returns, warranty, and support
- Return authorization, inspection, exchange/refund approvals, warranty registration/claims, repair/service cases, and support task routing.
- Link cases to customer, product, serial/batch, order, and project.
- **Exit:** complete after-sales traceability.

### Phase 9 — AI electronics assistant and operations
- Customer product search, datasheet Q&A, comparison, compatibility hints, BOM assistance, and custom project intake support.
- Internal supplier research, stock/procurement insights, enquiry triage, quotation drafts, and production planning.
- AI outputs are advisory; electrical safety, ratings, substitutions, design sign-off, pricing commitments, and external communications require qualified human review/approval.
- **Exit:** permission-scoped, source-grounded AI assistance with audit, confidence, and escalation.

### Phase 10 — Reporting and launch readiness
- Sales, margin, inventory ageing, procurement, supplier lead time, order fulfilment, returns, warranty, manufacturing yield, and service reports.
- Nepal VAT/accounting review, privacy, accessibility, SEO, performance, security testing, backups/restore rehearsal, monitoring, training, UAT, and rollback.
- International sales remain a separate approval gate.
- **Exit:** owner-approved UAT and operational readiness; production launch separately authorized.

## 5. Phase 1 implementation sequence

1. Re-read current Product schema, migrations, DTOs, service, public controller, staff UI, public routes, language content, permissions, and tests from the same `main` commit.
2. Produce a field-by-field gap matrix. Do not add columns already present or duplicate existing files/records.
3. Define bilingual product content strategy. Prefer explicit `en`/`ne` content with a deterministic fallback; do not machine-translate technical ratings or part numbers.
4. Define structured specification schemas by category and validation rules. Preserve unknown manufacturer fields without treating them as verified engineering facts.
5. Define document attachment access and public publishing rules. Reuse the existing secure file storage only after checking its scope model; never expose workspace-only files through public product endpoints.
6. Add additive Prisma migration(s) only for approved gaps. Test migration against empty and populated isolated databases; never reset or mutate production data.
7. Implement API DTO/service/controller changes, public-safe response selection, permissions, audit, and unit/integration tests.
8. Implement bilingual staff catalogue editing and public catalogue/detail UX, with responsive/accessible loading, empty, denied, and error states.
9. Run frozen-lockfile install, Prisma validate/generate, formatting, lint, type checks, API tests, web tests, production builds, and migration rehearsal.
10. Update this roadmap with exact files, migration name, test commands/results, and remaining gaps. Phase 1 is not complete until the end-to-end workflow is verified.

## 6. Nepal-first commercial and safety rules

- Currency defaults to NPR. Do not imply gateway support until merchant onboarding, callback verification, and settlement testing are complete.
- Product availability and delivery estimates must come from persisted operational data, never fabricated static values.
- Keep public selling price separate from internal cost, supplier price, margin, and approval thresholds.
- Electrical specifications and compatibility advice must cite manufacturer datasheets or validated company engineering records. AI must not invent voltage/current ratings or recommend unsafe substitutions.
- Customer-facing content is bilingual where practical; SKUs, MPNs, units, electrical symbols, and manufacturer model strings remain exact.
- Public customer records and internal employee workspace records have distinct authorization scopes.
- Do not deploy, send customer communications, charge/refund money, or alter production data as part of repository implementation without explicit approval.

## 7. Definition of Done

A phase is complete only when its real user workflow works across UI and API, persists correctly, is protected by server-side authorization, avoids public data leakage, is audited where appropriate, has automated tests, passes required build checks, and has documented migration/recovery evidence. A schema, API stub, mock page, or unchecked roadmap item is not completion.


## 8. Execution log

### 2026-12-13 — Phase 1 kickoff

Repository review confirmed:
- The repository is `bikash-ananda/BEOS`, with `main` as its default branch.
- The existing public storefront is already routed under `/[lang]/store`; product detail pages and public catalogue API endpoints exist.
- The public website language registry already includes both `en` and `ne`.
- Existing product schema and API already contain SKU, slug, category, product type, brand, manufacturer, model, MPN, origin, image URL, JSON specifications, unit/cost price, currency, warranty, active and published flags.
- The existing Product service already has a public response selection that omits `costPrice`, and a test asserts this redaction.
- Existing product/customer/quotation/accounting foundations should be extended, not duplicated.

Initial implementation delivered to `main`:
- Added a bilingual (Nepali/English) product-store landing and catalogue UI.
- Added bilingual product-detail, quote-basket and product-enquiry UI copy.
- Preserved existing public API routes and quote-enquiry workflow; no payment or order-creation claim is introduced.

Commits:
- Roadmap and approved decisions: `494309f963b942a6a027074b2565423a308508a0`
- Initial localization implementation and follow-up corrections: `f28e506130e2aec880d2cd8c57f1fa4974146c53`, `7658427a38f558eeda443e04ed478ff360813e31`, `383a55218eafca19542e7f3a08cfd8ddd6940bc1`, `81902d0c3809d9a097be1d333a12fe80f4b82f7d`, `8c350fb596f7bb9795e68f3569c4c6e1d711c040`, `821f9c964f54b86043dfc3d931a2652814336c20`, `54397d035695cffad4e9d13c738888ea3150fc9a`.

Verification status:
- Source changes were committed to `main`.
- The GitHub commit status currently exposes a Vercel deployment-blocked/invitation status, not a successful application build result. A passing TypeScript/lint/test/production-build result has **not** yet been established for these commits.
- Therefore the bilingual UI slice is implemented but **not yet verified or Phase 1 complete**. Run the repository CI/build checks and fix any failures before continuing to product data/schema work.

Next Phase 1 tasks:
1. Verify and complete bilingual UI tests and the current production build.
2. Add localized product name/description/category content with safe English/Nepali fallback; preserve technical identifiers and ratings verbatim.
3. Define category-specific technical specification validation and searchable filters.
4. Add secure datasheet/manual relations with explicit public-vs-staff visibility; do not expose workspace-only files.
5. Review staff catalogue management UI and add product lifecycle controls/audit evidence only where missing.


### 2026-12-13 — Bilingual catalogue data foundation

- Added optional Nepali product name and description fields to the existing Product model; existing English records remain valid and act as the fallback.
- Added DTO validation for the new Nepali fields and a constrained `lang=en|ne` catalogue query.
- Public list/detail endpoints now return the selected language while preserving deterministic English fallback.
- Public response mapping explicitly removes the internal translation storage fields and continues selecting no cost-price or stock-location fields.
- Storefront list and detail requests now send the selected locale to the API.
- Added a service test for Nepali selection, English fallback, and public-field redaction.
- Added an additive SQL migration; existing Product rows are not rewritten or deleted.
- The production workflow now validates on pushes to `main`, while container publishing and production deployment require a separate manual dispatch with `deploy=true`. This prevents ordinary development commits from implicitly deploying production.
- This slice still requires the GitHub Actions validation run to pass before being considered complete.


- Extended the catalogue content model with optional Nepali category labels and an internal product-source classification (company manufactured, in-house assembled, imported, authorized brand, engineering service). Existing records remain unclassified rather than being assigned a guessed origin.
- Extended the staff product editor to capture Nepali name, description, category, product type, and product source.
- Expanded product types to cover modules, assemblies, projects, and kits, in addition to components, devices, equipment, accessories, software, and services.
- Public category filtering and search now accept the displayed Nepali category label as well as the canonical English category.

- The staff catalogue now captures optional Nepali product and category labels, descriptions, product type, and source classification. API create/update paths trim the optional Nepali text, and internal product search also matches Nepali catalogue text.


#### Current Phase 1 implementation checkpoint

- Bilingual fields now include product name, description, and category; English remains the canonical fallback.
- Staff catalogue editor captures the bilingual content and product source classification.
- Product types include components, modules, assemblies, devices, equipment, accessories, projects, kits, software, and services.
- Public catalogue search and category filtering match both English and Nepali values.
- Product source classification remains internal and is not included in public product response selection.
- The additive migrations are `20261213164000_add_bilingual_product_content` and `20261213170000_add_product_category_and_source`.
- Current main implementation head before this checkpoint: `0d3cbb19d79ad825f99fdad53e10cb85b2bbe39a`.
- CI validation is pending; the run currently visible was created for an earlier Phase 1 commit and does not validate the latest fixes.


- Added a category-aware specification validator for common resistor, capacitor, diode, MOSFET, sensor, microcontroller/ESP32, motor, power-supply, and battery fields. It validates known field shapes and positive numeric values while preserving manufacturer-specific extension keys; missing fields remain allowed for drafts and engineering review is still required.


- Extended Nepali/English localization to the quotation basket and quote-request journey, including empty/success/error states, quantity controls, contact form, and customer-facing explanations.


- Replaced the dynamic product-detail path with a static-export-compatible `/store/product?slug=...` route. The product slug is read client-side inside a Suspense boundary, then the detail component retrieves current product data from the public API. New products no longer require rebuilding a statically exported site to create a detail page.


### 2026-12-14 — Product document security and validation checkpoint

- Added product document records linked to existing workspace FileRecords; supported document types include datasheets, manuals, pinouts, wiring diagrams, firmware, libraries, and sample code.
- Documents are private by default. Staff listing/attachment/update re-checks file readability against the requesting employee's file scope. Publishing/unpublishing is permission-gated and audited.
- Public document listing/download only includes documents explicitly published for active, published products; public responses omit storage keys and downloads set safe content headers.
- Added unit coverage for private-by-default attachment, published/active filtering, public metadata redaction, download access, and staff file-scope isolation.
- Migration: `20261214020000_add_product_documents`.
- CI run `49197263562` confirmed Prisma validation/generation, web lint, API/web type-check, API/web unit tests, isolated database migrations, API integration tests, API production build, web production build, and production Compose validation all passed. It failed only because API lint reported unused imports and formatting in the product-document service/controller. Those exact lint issues were corrected in commits `255903e3be550c03380e877bc95e3381d1486067` and `cd4839f0f15922ad4361f7d4060d1f4bd6ef1411`.
- A fresh CI run for the corrected head is still required. Phase 1 remains **in progress**, not complete, until that run passes and end-to-end staff/public document workflows are verified.

### 2026-12-16 — Main-branch continuation audit and storefront build correction

- Reconfirmed the canonical repository and workflow: `bikash-ananda/BEOS`, direct work on `main`; no new branch or PR created.
- The latest pre-fix main commit was `7bd4132c941d765f98c8f02f7641f38ec5846b26`.
- The current main history already contains additional inventory/procurement, sales-order, checkout/cart, order-tracking, and public rate-limiting implementation commits. These are existing work and must be audited rather than recreated. Their presence does not itself establish that the corresponding roadmap phase is complete.
- The latest available GitHub Actions validation run for the pre-fix head passed dependency installation, Prisma validation/generation, API and web lint, API type-check, API and web unit tests, isolated migrations, API integration tests, API production build, and production Compose validation. It failed at web type-check / web production build in `apps/web/src/components/orders/orders-workspace.tsx`: string concatenation produced a plain `string` instead of the generated `ApiPath` type for order status and payment endpoints.
- Corrected both dynamic order endpoints to use typed template-literal paths. Commit: `35f05d2f0c9e9ba97585f38ee87d347774114efe`.
- Verification of this correction is pending a fresh GitHub Actions validation run. The earlier run is not evidence that the fix passes.
- No production deployment, production migration, payment-provider activation, or live customer transaction was performed.
- Next: verify the new commit in CI; then audit the already-present inventory/procurement and checkout/order implementations against the approved phase gates, fix concrete gaps, add workflow/security tests, and update this roadmap with evidence. Do not mark Phase 1 or Phase 2 complete until their end-to-end acceptance criteria pass.

### 2026-12-16 — Public, shop and staff domain architecture audit

- Studied the current Next.js static-export routes/layouts, API authentication and RBAC, commerce and inventory endpoints, Docker Compose topology, both Caddy proxy layers, runtime environment and production workflow.
- Recorded the approved domain design in [MITRA_SUBDOMAIN_ARCHITECTURE.md](MITRA_SUBDOMAIN_ARCHITECTURE.md): apex public company website; public `shop.` storefront; staff-only `admin.` workspace; `www` redirects to apex. Inventory remains a module under admin; no public API hostname is planned initially.
- Confirmed that the existing Next.js, NestJS API, PostgreSQL, file storage and shared BEOS records should be reused. No second application backend or database is required.
- Identified implementation gaps: dedicated storefront shell, cross-host navigation and SEO/canonical routes, explicit host-origin configuration, customer authentication boundary, and narrower order/inventory/procurement permissions.
- Confirmed the current deployment still uses one web listener on `127.0.0.1:8081`, with the API and database private to the Compose network. The subdomain design must preserve this topology and make additive changes only to the existing host Caddy configuration.
- GitHub Actions run #210 (`49796271180`) passed all validation steps; its build and deploy jobs were skipped because it was triggered by a push rather than the required manual deployment dispatch. No production deployment or DNS/Caddy changes occurred.
- Reconfirmed `main` as the canonical branch; no open PRs were present. Older divergent branches were not merged.
- Phase 1 Catalogue Foundations remains in progress. The domain work does not bypass its exit criteria or imply that checkout, payments, inventory operations or production selling are complete.
- Next sequence: complete the current Phase 1 acceptance gate; implement the three web shells and cross-domain links; strengthen customer/employee identity and resource-specific RBAC; test host routing, same-origin API, cookies, WebSockets and static export; then prepare DNS/Caddy changes for a separately authorized deployment.

### 2026-12-16 — Storage-light catalogue and public stock study

- User requirement: keep VPS storage use low; use real official company/manufacturer product image links rather than accumulating product photos on the BEOS server; show truthful electronic-component stock availability.
- Recorded the detailed policy in [MITRA_STORAGE_LIGHT_CATALOGUE.md](MITRA_STORAGE_LIGHT_CATALOGUE.md) and linked it from [MITRA_SUBDOMAIN_ARCHITECTURE.md](MITRA_SUBDOMAIN_ARCHITECTURE.md).
- Confirmed the Product model already has `imageUrl`; the storefront grid renders that URL directly in the browser. Product detail still shows a generic icon, so image rendering is incomplete.
- Confirmed public catalogue endpoints exclude internal cost and supplier fields, but currently do not return stock availability. Existing Stock and StockReservation records plus internal availability calculations can be reused; no second stock ledger is needed.
- Confirmed production Compose mounts a persistent `beos_uploads` volume and API currently stores workspace/product-document uploads locally. Product photos must not use this upload path. Official datasheets/manuals should also use external links by default; existing private company documents remain subject to controlled storage and retention.
- New implementation requirements: external HTTPS image URLs with source provenance; safe fallback/alt text; separate external product-resource links; public stock summary computed from active sellable warehouses less active unexpired reservations; no warehouse/cost/supplier leakage; non-stock service/made-to-order states; checkout must revalidate and reserve stock to prevent overselling.
- No image files were downloaded, no server storage or volumes were changed, and no DNS/Caddy/production changes were made. Actual live VPS disk usage has not been checked, so no claim about current free space or volume size is made.
- Next work: finish the existing Phase 1 catalogue acceptance gate; implement URL/provenance and external resource links; render remote images on product detail; implement public stock summary and role-safe Inventory UI; add storage, privacy, stock concurrency and browser tests; then continue the three-host routing work.


### 2026-12-16 — BEOS-wide data hosting and storage minimization policy

- Established [BEOS_DATA_HOSTING_POLICY.md](BEOS_DATA_HOSTING_POLICY.md) as the common placement policy for MITRA and BEOS.
- Default: keep only essential protected operational data and runtime requirements on the production VPS; use reviewed free-tier/low-cost external hosting or official upstream sources for public, non-sensitive, replaceable assets and datasets.
- Customer personal data, orders, payments, inventory/procurement records, credentials, signing keys and private business documents must not be placed on public/free public storage. Business records remain in the protected BEOS database unless a separately reviewed migration is approved.
- External providers must be reviewed for commercial-use terms, privacy, access controls, quotas, bandwidth, exportability, availability and exit strategy. Free-tier availability is not guaranteed.
- This is an architecture policy and documentation change only. No provider has been selected or connected; no production data has been moved or deleted; no VPS, volume, DNS, Caddy or deployment configuration has been changed.


## 2026-12-16 — Next execution plan (storage-light and release-gated)

### Working rules
- Continue directly on `main`; no feature branches or PRs for this work.
- Keep the existing BEOS modular monolith, Product, Customer, Stock, StockMovement, Order and accounting records. Do not create parallel ledgers or services.
- Public images and public technical documents remain external URL references. No image mirroring, public-file uploads, server-side image proxy, or new media binary store.
- Keep customer, order, payment, inventory, procurement, credential and security records protected. External free-tier storage is not approved for private or authoritative business data.
- No production deployment, DNS/Caddy modification, volume cleanup, destructive migration or production-data move without a separate explicit approval and verified recovery gate.

### Execution order

**Gate A — Restore a clean CI baseline**
1. Resolve the API Prettier failures in the new public-stock service and tests.
2. Wait for and inspect the CI run for the latest `main` commit; require every lint, type-check, unit test, isolated migration/integration test and production build to pass.
3. If CI identifies functional issues, fix them on `main` and repeat. Do not treat a successful TypeScript build as proof of business correctness.

**Gate B — Complete Phase 1 catalogue**
1. Audit the current Product schema, product DTOs, migrations, public API, staff editor, product detail page and tests from one exact `main` SHA.
2. Add minimal image provenance metadata (source name, official product/source page URL, verification timestamp and attribution/licence only where required); continue to store image URL strings only.
3. Add a small external product-resource relation for official datasheets, manuals, pinouts, wiring references and firmware links. Public resources must be explicitly published; private company files remain access-controlled.
4. Verify image URLs are HTTPS and source-reviewed. Do not fetch user-supplied URLs server-side and do not bypass manufacturer hotlink or reuse restrictions.
5. Verify public stock query semantics against the actual Prisma schema: active sellable warehouses only, active unexpired reservations only, and no unreceived purchase-order quantities. Do not disclose internal warehouse, supplier, cost or reservation details.
6. Prefer status-only stock display by default; exact quantity should be a product/management-controlled public setting, not an accidental leak of operational quantity.
7. Add tests for multi-warehouse aggregation, inactive warehouses, expired reservations, zero stock, service/software and made-to-order products, public DTO redaction, external resource visibility, image fallback and the absence of local image writes.
8. **Exit:** Phase 1 passes CI and API/UI acceptance tests; staff can safely manage the public catalogue; customers see accurate public product information.

**Gate C — Inventory and procurement (Phase 2)**
1. Reuse the existing Stock and StockMovement ledger and existing supplier/product schema after a duplicate-model audit.
2. Complete staff-only supplier profiles and supplier-product references, warehouse/location controls, purchase orders, receiving, transfers, adjustments and reorder alerts.
3. Add permission checks and audit events for every stock-changing operation.
4. Ensure receiving and stock allocation are transaction-safe; concurrent orders must not oversell.
5. **Exit:** movements reconcile to on-hand stock, reservations reconcile to availability, and unauthorized staff cannot alter inventory.

**Gate D — Commerce and operational readiness**
1. Complete customer/RFQ/quotation flow before expanding checkout.
2. Implement cart, checkout, order lifecycle, invoice and fulfilment by reusing existing customer/order/accounting models.
3. Verify Nepal tax treatment, delivery zones/couriers and merchant payment onboarding before enabling live collection.
4. Run end-to-end UAT, security/privacy review, backup restore rehearsal, monitoring and rollback checks.
5. Deploy only after all gates pass and production deployment is separately authorized.

### Current immediate status
- Storage policy and storage-light catalogue design are documented on `main`.
- Public stock status, remote image rendering and HTTPS URL validation have been implemented in code, but are not yet accepted as release-ready. Exact available quantities are now redacted from public API responses and storefront labels; the UI shows only In stock / Low stock / Out of stock / Available on request.
- Latest verified CI run before the formatting correction failed only at API lint; API/web type-checks, API/web unit tests, isolated migration/integration tests and production builds passed in that run.
- API formatting corrections and public stock quantity redaction have now been committed to `main`; a new CI result is still pending and must be checked before claiming the baseline is green.
- No production VPS, DNS, Caddy, database, upload volume or customer data has been changed by this execution.


### Catalogue provenance implementation — 2026-12-16
- Added nullable Product fields for image source name, official source/product page URL, attribution/licence note, and source review timestamp.
- Added additive migration `20261216131000_add_product_image_provenance`; it adds nullable columns only and does not rewrite or delete existing product data.
- Product create/update DTOs validate image and source page URLs as HTTPS.
- Admin product form now captures source name, official source page and attribution note. No image binary upload is introduced.
- Editing image/source details clears the review timestamp and automatically moves the product back to Draft, requiring a fresh publish review.
- Publishing a product with an image now requires source name and official source page URL; successful publish records the review timestamp.
- Public catalogue/detail APIs expose only image URL and its source/attribution metadata, never review internals, cost, supplier or stock quantities.
- Product detail displays an attribution link with `noopener noreferrer`.
- Added service tests for the publish provenance gate. Full CI is required to validate schema, migration, API and UI integration before this is accepted.
- Official source URL and source name are staff-provided provenance, not automated proof of copyright permission. Staff must still confirm manufacturer/authorized-source reuse terms before publishing.

- Storefront product images use direct HTTPS browser requests with `referrerPolicy="no-referrer"`; the API does not proxy or cache images. The API Helmet CSP remains unchanged because API response CSP does not govern the storefront HTML document.
- External manufacturer resources (datasheets/manuals/pinouts/firmware) are still a remaining catalogue task. The existing local ProductDocument upload path must not be used for public manufacturer material by default; implement a URL-first resource path before declaring catalogue Phase 1 complete.
- Latest workflow #237 reached all web/API builds and Compose validation, but its required-validation gate failed because API lint reported formatting issues in the stock unit test file. That test file has since been reformatted; subsequent code/migration commits have not yet produced a verified CI run. Do not treat the baseline as green until the latest main SHA passes.


### 2026-12-16 — Subdomain implementation on main (verification pending)

- Continued directly on `main`; no new branch or pull request was created.
- Added a dedicated static-export shop route tree at `/shop/[lang]/...` for the existing catalogue, product detail, checkout, quotation and order-tracking components. The new shop layout has customer navigation, company-site and staff-portal links, English/Nepali switching, and shop-specific metadata.
- Added shop-specific `robots.txt` and `sitemap.xml`. Checkout, quotation, tracking and query-driven product-detail routes are marked non-indexable; only the catalogue landing routes are included in the shop sitemap.
- Updated the corporate header so the Products entry opens `shop.mitrasolution.com.np`, the logo returns to the corporate home page, and Staff Portal opens `admin.mitrasolution.com.np/login`.
- Updated the inner `deploy/Caddyfile`: requests to the shop host are internally mapped to the dedicated static `/shop/[lang]` route tree while preserving browser URLs and same-origin `/api/*`; admin responses receive `X-Robots-Tag: noindex, nofollow`; staff workspace paths on the apex host redirect to the admin host. API requests are handled before shop path rewrites.
- Updated `deploy/.env.production.example` and `docs/production-deployment.md` for the exact three HTTPS browser origins and additive outer Caddy host blocks for apex, shop, admin and www redirect. No wildcard DNS or public API hostname is introduced.
- Main implementation commits include `e703cba5` (shop layout), `4d767d50` (shop styling), `844d0937` through `5485115d` (static shop routes and metadata), `d6ceb788` (corporate navigation), `ba2566b2` and `4687aced` (inner Caddy routing), `d7d32fea` (origin example), and `36396ea6` (deployment runbook).
- **Verification pending:** latest host-routing changes have not yet completed a new CI run. Next verify TypeScript/lint, static export output paths, Caddy configuration syntax, browser navigation, page refresh/deep links, API and Socket.IO routing, language selection, and host-only employee cookies. Correct any failures before deployment.
- **Not applied:** no DNS records, VPS Caddy configuration, production environment file, firewall, live containers, database, or production data have been changed. The outer host Caddy changes remain an operator/deployment action after verification and explicit deployment approval.
- Subdomain implementation is therefore **in progress, not production-complete**. Customer authentication, resource-specific staff RBAC and complete commerce launch gates remain separate requirements.


## 2026-12-23 — Owner direction and current-main implementation audit

### Approved product direction

Mitra Solution is to become an **AI Agents-powered Electronics R&D Procurement Marketplace** for Nepal, operated as a company-owned single-vendor store inside BEOS. The approved AI roles are Sales, Engineering/Product Discovery, BOM, Inventory Read, Pricing/Quotation Drafting, Procurement Research, Order Support, Customer Support, and SEO/Knowledge assistance. Implement them as bounded roles under one permission-aware orchestrator, not as separate backends or duplicate data stores.

Roll out AI in stages: (1) read-only, source-grounded product/datasheet answers; (2) inventory-aware recommendations and BOM drafts; (3) RFQ/quotation drafts using approved prices and policies, with staff approval before sending; (4) order-support actions through existing authorized commerce APIs; (5) further operational automation only with idempotency, audit, limits, and explicit approval. Never let AI invent price, stock, technical ratings, compatibility, lead times, delivery promises, or payment status. No autonomous discounts, purchases, refunds, payment confirmations, or contractual/customer commitments without authorization.

### Audit evidence — repository head

- Audited canonical repository bikash-ananda/BEOS, branch main, head 7cb88a20fc5c960bf8c4de27b06e0c62795bae35 before this documentation update.
- Latest GitHub Actions run associated with that head: run 51215900894, workflow “Deploy MITRA to production”. The validate job passed; build and deploy were skipped. The commit also reports a failing external Vercel status context. Therefore this run does **not** prove a new production deployment or a green Vercel deployment.
- Existing modules are registered in apps/api/src/app.module.ts: Products, Quotations, Inventory, Orders, Customers, Enquiries, and PublicChat. Reuse these; do not recreate them.
- Existing PublicChat is a public knowledge assistant using a local MCP bridge for search_public_company_knowledge. Its system policy explicitly prevents final price/availability claims and directs pricing or project decisions to a human/WhatsApp handoff. It is not yet a transactional sales/engineering/procurement agent system; no dedicated agent orchestrator is registered in the API module list.

### Verified existing capability and gaps

**Catalogue**
- Product model and DTOs already include bilingual name/description, SKU, category/type, brand/manufacturer/model/MPN, origin/source, HTTPS image URL and provenance, structured specifications, unit/cost price, currency, warranty, publication state, and stock/product-document relations.
- Public catalogue endpoints exist. Product document handling exists for controlled uploaded files; the roadmap's URL-first external manufacturer-resource path (datasheets/manuals/pinouts/firmware) remains outstanding.
- Catalogue Phase 1 remains **in progress/unverified** until the complete staff/public workflow, external resources, authorization/privacy tests, and current-head CI acceptance pass.

**Inventory and procurement**
- Existing Prisma models and API include suppliers, supplier-product links, warehouses, purchase orders/items, receiving, stock ledger/movements, reservations, transfers, and reorder alerts. This is substantial implementation to audit and harden, not a greenfield gap.
- Current inventory controller class is guarded by products.read; its supplier, purchase-order, stock-ledger, transfer and warehouse GET routes therefore share a broad product-read permission. This permission also reaches roles that need catalogue access but should not automatically see supplier/procurement internals. Introduce appropriately scoped inventory/procurement read permissions and test role separation before operational use.
- Stock reservation, purchase receiving, transfers and adjustments require end-to-end reconciliation, concurrency, audit, and authorization tests before Phase 2 can be accepted.

**Customer, RFQ and quotations**
- Public enquiry intake exists; staff quotation APIs support draft, submit, approve/reject, mark-sent, and staff-recorded accept/decline transitions.
- The inspected quotation controller is employee-permission protected. A customer-facing quotation review/acceptance portal and customer authentication/account boundary were not found in the inspected customer/store routes. Confirm route coverage in the full UI audit and add a customer-safe workflow without exposing employee workspace permissions.
- Quotation conversion into an order must be implemented/verified without re-keying prices or customer details.

**Storefront, checkout and orders**
- A bilingual storefront, product detail, cart and checkout UI exist. Public checkout endpoint POST /public/orders exists and recalculates unit prices from active/published database products; it supports NPR only and creates order/payment records with a stock reservation in a serializable transaction.
- Checkout currently hardcodes tax and shipping to zero. The customer-facing page calls its totals estimates and says stock/delivery will be reviewed by staff; this is an order-request workflow, not yet a fully priced/fulfilled online purchase.
- Server checkout accepts only COD and BANK_TRANSFER. eSewa, Khalti and Fonepay are disabled in the UI; no verified live gateway integration or signed provider callback was established by this audit.
- Public order tracking uses order number plus customer email. No customer account portal was found in the inspected routes.
- Staff order listing is protected by products.read and returns customer contact details and payment records. This is too broad: add dedicated order-read/manage permissions and verify staff-role isolation.
- Manual payment confirmation accepts a staff-supplied provider reference; it must not be confused with gateway verification. Payment provider callbacks, reconciliation, invoices, shipping charges/zones, fulfilment and refund workflows remain launch gates.

### Priority gap register and execution order

1. **P0 — Baseline and release evidence:** resolve the failing Vercel status or document whether Vercel is an obsolete/unused integration; ensure the current main validation/build checks are green. Do not treat a skipped deploy as a deployment.
2. **P0 — Security/RBAC:** narrow inventory/procurement and order read permissions; add role tests proving sales, storekeeper, accountant and admin see only their required records.
3. **P0 — Catalogue exit gate:** finish URL-first public manufacturer resources, product detail technical content, source verification, public DTO redaction and staff publication workflow; run API/UI tests.
4. **P1 — Inventory acceptance:** verify receiving, reservations, transfers, stock ledger reconciliation, expiry/release, concurrent checkout, and audit evidence using isolated test data.
5. **P1 — Customer/RFQ/quotation:** complete customer-safe enquiry and quotation review/acceptance, approval, and quotation-to-order conversion.
6. **P1 — Checkout correctness:** define Nepal tax treatment, delivery zones/charges, stock/backorder policy, customer consent and order confirmation semantics; retain COD/bank transfer until merchant gateway onboarding and callback verification are complete.
7. **P1 — Agentic AI foundations:** define agent registry, orchestrator contract, tool permissions, evidence/provenance, durable task/audit records, approval queue, retries/idempotency, and model-provider abstraction. Start read-only against verified catalogue/knowledge data; add stock and quotation tools only after their phase gates pass.
8. **P2 — Sales agents:** implement Sales + Engineering/Product Discovery + BOM agents, then quotation drafting and customer support, with human approval before any external commitment.
9. **P2 — Launch hardening:** security/privacy review, browser UAT, accessibility/performance, accounting/tax review, restore rehearsal, monitoring, rollback, and explicit production launch authorization.

### Safety and deployment boundary

This audit and documentation update did not change production services, DNS, Caddy, environment secrets, live database records, payment providers, customer communications, or production deployment. All future implementation remains directly on main; use additive migrations and existing BEOS modules. Production deployment, production migrations, live payment activation, supplier purchases, and external customer messaging require separate explicit authorization.

### 2026-12-23 — 1,000+ component catalogue and fast stock-entry requirement

Owner requirement:
- Mitra must be able to display and maintain a catalogue of at least 1,000 electronic components, with product images and complete, useful technical/commercial details.
- Staff must be able to add newly received stock quickly without manually rebuilding the product record each time.

Approved implementation direction (extend the existing Product and Inventory/Procurement domains; do not create parallel catalogues or stock tables):

1. **Bulk catalogue onboarding**
   - Support validated CSV/XLSX import using a downloadable template, column mapping, preview, row-level errors, duplicate detection, and a final staff confirmation before records are written.
   - Match existing products using SKU first, then manufacturer + MPN/model; never silently overwrite a different product.
   - Allow draft catalogue records with incomplete fields, but block publication until required identity, image/source, and category-specific technical fields are reviewed.
   - Support staged batches, resumable processing, import history, and audit records so 1,000+ rows do not require one-at-a-time entry.
2. **Image and document library**
   - Support multiple product images, primary image selection, thumbnails, and datasheet/manual/pinout links or controlled uploads.
   - Prefer manufacturer-authorized assets, official product pages, and supplier-provided media with recorded source/provenance and usage rights. Do not bulk-copy arbitrary web images or present a visually similar component as the exact part.
   - Preserve source URL, attribution/licence status, verification status, and reviewer; show a clear placeholder where a verified image is not yet available.
3. **Complete, category-aware product data**
   - Reuse existing bilingual name/description, SKU, brand, manufacturer, model, MPN, origin, image, JSON specifications, unit, price, currency, warranty, and document relations.
   - Add category-specific field templates and validation for boards, sensors, ICs, passives, power devices, motors/drivers, batteries, connectors, tools, and instruments. Preserve exact part numbers, units, tolerances, ratings, package, pinout/interface, operating limits, and manufacturer revision where available.
   - Distinguish manufacturer-confirmed facts, supplier-provided data, staff-verified details, and unverified/imported claims. Missing values remain unknown; never infer electrical ratings from an image or product name.
4. **Fast stock receiving**
   - Separate the reusable product master record from each stock receipt. Receiving existing stock must not create a duplicate product.
   - Provide a quick receive flow: scan/search SKU or MPN → select existing product → choose warehouse/bin → enter received quantity and unit cost → supplier/reference and received date → confirm.
   - Support bulk receiving from a purchase-order delivery or CSV/XLSX, barcode/QR scanning where available, and an explicit “create draft product” path for genuinely new items.
   - Update on-hand/available/incoming quantities only through the existing auditable stock ledger and receiving workflow. Preserve damaged, quarantined, reserved, and available quantities separately where supported.
5. **Staff usability and safeguards**
   - Provide searchable/filterable catalogue with image thumbnails, category, SKU/MPN, stock status, and low-stock indicators; product detail should expose full technical information and documents.
   - Add duplicate warnings, unit validation, negative/invalid quantity protection, permission checks, and a preview/confirmation step for bulk changes.
   - Public catalogue must show only approved/published fields and must never expose cost price, supplier terms, internal bin locations, or unverified claims.

Acceptance gates:
- Import at least 1,000 representative product rows in an isolated test environment with images/source references and category-specific specifications; report accepted, duplicate, and rejected rows.
- Demonstrate that re-importing the same file is idempotent and does not duplicate products or stock.
- Receive stock for existing products in a small number of steps; verify stock ledger, warehouse balances, and audit history.
- Verify product images and datasheets open correctly, source/provenance is visible to staff, and public DTOs remain redacted.
- Test permissions, malformed files, duplicate MPN/SKU, missing images, invalid units/ratings, and partial import recovery.

Execution order:
- First inspect the current staff product editor, media/document schema, inventory receiving UI/API, and import/export libraries already present in the repo.
- Then implement the import preview/validation pipeline and category templates; do not begin by inserting a large unverified product dump.
- Implement image provenance and staff media review before any automated image enrichment.
- Complete quick stock receiving on top of the existing purchase-order/receiving/stock-ledger flow.
- Build a curated, source-grounded initial catalogue of 1,000+ parts after the import pipeline passes acceptance tests.

This is a catalogue and stock-management requirement, not authorization to purchase inventory, scrape copyrighted image collections, change production stock, or deploy to production.

### 2026-12-23 — External free storage policy for public catalogue assets

Owner decision:
- Do not use the Azure VPS filesystem as the primary store for public catalogue images, datasheets, manuals, pinouts, or other reusable public product assets.
- Prefer free external object storage/CDN tiers, while keeping the BEOS database as the source of truth for product identity, commercial data, inventory, and asset metadata.

Provider evaluation (checked 2026-12-23; free quotas can change):
- **Cloudflare R2 Standard** is the preferred first candidate for product images and public documents: current free tier lists 10 GB-month storage, 1 million Class A operations/month, 10 million Class B operations/month, and no egress charge. The free allowance applies to Standard storage, not Infrequent Access. See https://developers.cloudflare.com/r2/pricing/.
- **Supabase Storage Free** currently lists 1 GB file storage and 5 GB egress, alongside a 500 MB database quota; free projects may pause after one week of inactivity. This is a possible small secondary/test option, not the default catalogue asset store. See https://supabase.com/pricing and https://supabase.com/docs/guides/storage/pricing.
- **Cloudinary Free** currently lists 25 monthly credits shared across transformations, storage, and bandwidth. Useful for testing image transformations, but its credit model should be measured before adopting it for the full catalogue. See https://cloudinary.com/pricing.

Architecture and controls:
1. Keep product master, SKU/MPN, category, verified technical specifications, public price, stock ledger, warehouse balances, and asset metadata in the existing BEOS PostgreSQL database. Do not move transactional inventory/order data into a public free file store.
2. Store public product images and approved public documents in external object storage. Save stable object keys, canonical public URLs, MIME type, size, checksum, source/provenance, licence/permission status, verification status, and primary-image flag in the existing product media/document relations.
3. Use an S3-compatible storage adapter so the application is not hard-wired to one vendor. Cloudflare R2 is the initial candidate; provider credentials stay in server-side secrets. Do not expose secret keys in the browser or repository.
4. Use direct-to-storage presigned uploads for authorized staff where supported; validate file size/type, sanitize names, checksum uploads, and require review before public publication. Do not proxy large files through the VPS API unless necessary.
5. Public reads should use public, cacheable object URLs/CDN delivery. Staff-only documents must remain private and use short-lived signed URLs; never make every uploaded file public by default.
6. For manufacturer datasheets and other files already hosted publicly, prefer linking to the official source rather than copying the file. Only mirror assets when reuse/redistribution rights are clear and provenance is recorded.
7. Add usage monitoring and quota alerts; define a provider migration/export path. Free-tier quotas are not an uptime or durability guarantee, so retain source URLs/checksums and avoid making the only copy of critical business records dependent on a free service.
8. Keep only temporary upload buffers/cache and essential application data on the VPS; enforce cleanup and size limits. Do not add a new database, storage daemon, or microservice for this feature.

Acceptance gates:
- Upload and serve representative images/documents from the external provider with no persistent asset copy on the VPS.
- Verify public/private access boundaries, MIME/size validation, checksum, CDN caching, and staff review.
- Verify product detail and bulk import continue to work when storage provider is unavailable; show a graceful missing-asset state and retry path.
- Demonstrate export/migration of stored assets and metadata to another S3-compatible provider.
- Confirm free-tier usage and over-quota behavior before enabling production uploads. No provider account, paid plan, production secret, or production deployment is created/changed without owner approval.


### 2026-12-23 — Manufacturer-enriched master component library and stock-only staff workflow

Owner clarification:
- Build a reusable, pre-populated **Electronic Components Master Library** before asking staff to enter products one by one.
- The library should contain genuine manufacturer product photographs and structured technical specifications for 1,000+ common electronic components, boards, modules, sensors, ICs, passives, power devices, motors/drivers, connectors, tools, and instruments.
- Staff should not have to manually write product titles, descriptions, or technical specifications for a product already present in the master library. Staff should search/select the correct manufacturer part and maintain only Mitra's operational stock state (in stock / out of stock, and quantity when applicable), with price and other commercial fields handled in the existing authorized workflow.
- The owner does not require source citations/attribution to be displayed in the customer-facing catalogue. This does not waive the need for internal provenance, verification, or image/data usage rights.

Required design:
1. **Separate global component master from Mitra's sellable inventory record.** The master entry represents the canonical manufacturer part (manufacturer, MPN, model/revision, normalized category, technical specifications, genuine product image, and available technical documents). The existing BEOS Product record remains the company-specific sellable item (SKU, price, publication state, warranty, and relations to existing stock/warehouse/ledger records). Link them by a stable master-part identifier; do not create a parallel stock ledger or duplicate Product when staff adds stock.
2. **Prebuilt catalogue ingestion.** Create an automated, repeatable enrichment/import pipeline that can assemble records from approved manufacturer product pages, official datasheets, and licensed/authorized component catalogue datasets or APIs. Normalize manufacturer names, MPNs, units, category attributes, and image variants; deduplicate by manufacturer + exact MPN, retaining package/revision distinctions where meaningful. Never infer identity or electrical ratings from a visually similar image.
3. **Genuine images and data quality.** Use the exact part's manufacturer image where the source and reuse terms permit. If an image cannot be legally reused or exact identity cannot be verified, retain an official product-page/datasheet link internally and show a neutral placeholder rather than copying an arbitrary image. Parse technical specifications from official datasheets/product records where possible; preserve units, tolerances, package, pinout/interface, operating ranges, revision, and unknown values. Do not fabricate missing fields or silently translate technical identifiers.
4. **Internal provenance, not customer-facing source clutter.** Keep source URL/provider, retrieval date, licence/permission status, checksum, parser/import version, confidence, and review state in internal metadata for traceability and refresh. The public product page need not display source citations unless the owner later asks for them.
5. **Human review by exception.** Automatically stage high-confidence records with exact manufacturer + MPN match and authorized media. Route ambiguous MPN collisions, conflicting specifications, uncertain images, missing usage rights, and low-confidence extraction to a staff review queue. Do not publish uncertain records as verified.
6. **Fast staff workflow.** Staff searches/scans MPN, barcode, or component name; selects the exact master part; confirms or creates the linked Mitra Product/SKU only if it does not already exist; then updates stock availability and quantity through the existing inventory receiving/stock ledger workflow. Existing products must be reused. Stock status must be derived from inventory quantities/policy rather than a manually editable flag that can contradict the ledger. Permit an explicit out-of-stock state only where the business policy supports it.
7. **External asset storage.** Store reusable public images and approved documents in the approved external object-storage/CDN adapter (Cloudflare R2 remains the preferred candidate subject to account/quota/rights review), not persistently on the Azure VPS. Store only URLs/object keys and metadata in BEOS. Do not create a new database or microservice.
8. **Refresh and lifecycle.** Support scheduled/manual refresh of manufacturer data with change detection and review before overwriting staff-approved content. Preserve the previous verified version and audit changes. Manufacturer discontinuation/obsolescence must not automatically delete Mitra stock or historical orders.
9. **Rights and practical constraints.** “Publicly visible” does not automatically mean “free to copy or redistribute.” Use datasets/APIs and images only under their applicable licence/terms; do not scrape or mirror restricted assets. Prefer manufacturer-hosted image URLs where permitted, while accounting for hotlink restrictions and URL stability. Do not claim that 1,000+ records or images are ready until an actual dataset has been ingested, deduplicated, rights-checked, and tested.

Acceptance gates:
- Demonstrate at least 1,000 distinct manufacturer-part master records with exact MPNs, useful category-specific specifications, and genuine images or an honest placeholder/official link where reuse is not permitted.
- Audit a sample across multiple categories against the manufacturer datasheet/product page; report field accuracy and image-to-MPN match rate.
- Prove duplicate manufacturer/MPN imports are idempotent and package/revision distinctions are retained.
- Prove staff can find a master part and update stock without retyping technical details or creating duplicate products/stock movements.
- Prove stock availability shown publicly matches the existing inventory ledger and defined availability policy.
- Prove internal provenance/rights metadata is retained while customer-facing source citations are omitted by default.
- Prove uncertain/conflicting data is held for review and cannot be published as verified.
- Prove assets are served from external storage/CDN and no persistent product-asset copy is added to the VPS.

Execution order:
1. Inspect current Product, ProductDocument/media, category/specification, inventory receiving, and staff catalogue UI before choosing the master-part schema.
2. Evaluate lawful, machine-readable manufacturer/catalogue datasets and APIs; create a source/rights matrix before ingestion.
3. Implement the master-part mapping and import/enrichment pipeline with deterministic deduplication and row-level review.
4. Ingest and validate a small cross-category pilot, then scale to 1,000+ after accuracy and rights gates pass.
5. Implement staff search/select + stock-only workflow and end-to-end tests.
6. Do not change live stock, create provider accounts/secrets, or deploy without explicit approval.


### 2026-12-23 — Manufacturer Master Library: source research and implementation contract

Owner decision:
- Build a pre-populated, searchable electronics component master library so staff do not manually author manufacturer descriptions, photographs, or technical specifications for every catalogue item.
- Staff should normally search/select the exact part and maintain only Mitra's own commercial fields: in-stock/out-of-stock status through the existing inventory workflow, received quantity, selling price, and internal SKU where needed.
- Manufacturer identity, MPN, model, canonical product description, structured specifications, product image URL, datasheet URL, lifecycle/compliance attributes and related manufacturer metadata should be prefilled when a reliable source provides them.
- Customers do not need to see data-source attribution. Internal provenance, provider record identifiers, source URL, retrieval time, licence/terms status and verification state must remain stored for audit, correction and takedown handling.

#### Research findings (official/public provider documentation reviewed 2026-12-23)

1. **Mouser Search API — first integration candidate.**
   - Official documentation advertises access to more than 8 million products, manufacturer part number/name, description, category, image URL, datasheet URL, packaging, compliance/lifecycle fields and availability/pricing.
   - Published limits: up to 50 results per call, 30 calls/minute and 1,000 calls/day. API access requires a My Mouser account and API request/access key.
   - Official references: https://www.mouser.com/en/api-search/ and https://api.mouser.com/api/docs/ui/index?urls.primaryName=api%2Fdocs%2FV2
   - Important: API access does not automatically grant unrestricted republication or permanent copying of every image/data field. Review the current API Terms and obtain any required permission before exposing data publicly or copying assets.

2. **DigiKey API — second integration candidate.**
   - Official developer portal provides product search/information and requires a My DigiKey account plus developer registration/token.
   - Its API User Agreement permits display for defined purposes; display on a downstream public website requires prior approval, and the agreement requires clear attribution. This does not match the owner's preference for a customer-facing catalogue without visible source attribution unless DigiKey explicitly approves a compliant arrangement. Do not import/publish DigiKey images or data until this permission is resolved.
   - Official references: https://developer.digikey.com/ and https://developer.digikey.com/api-user-agreement

3. **TrustedParts / ECIA — authorized distributor discovery candidate.**
   - Official API documentation describes a sponsored API that is free in almost all circumstances, with access to authorized distributor offers for more than 37 million unique part numbers and around 3,000 manufacturers.
   - Standard responses include part numbers, descriptions, manufacturer, product URLs and datasheet links. Product specifications and images are optional/approval-dependent; public website data syndication may require a separate agreement.
   - Treat it as an authorized-source/distributor discovery layer, not automatically as a reusable unrestricted image/specification dump.
   - Official reference: https://www.trustedparts.com/en/docs/api/trustedparts-api

4. **Manufacturer-owned sources remain the authority for exact technical truth.**
   - Where a distributor response includes a direct manufacturer datasheet/product URL, use it to cross-check the exact MPN and revision. Manufacturer documents remain preferred for ratings, pinouts, safety limits and lifecycle notices.
   - Example official manufacturer documentation: https://documentation.espressif.com/ESP32_datasheet_en.pdf
   - Do not use generic search thumbnails, scraped marketplace images, guessed model matches, or unofficial product photos as exact product images.

#### Implementation contract

- Add a provider-neutral ingestion/enrichment adapter layer inside the existing BEOS API/application boundary; do not create a second database, microservice, or persistent image archive.
- Provider credentials, when approved and obtained, must be server-side secrets only. Never place API keys in browser code, Git, logs, public DTOs or seeded files.
- First run in read-only discovery/dry-run mode. Normalize and deduplicate by manufacturer + exact MPN (case/whitespace normalization only where safe); retain provider IDs and raw provider payload only if terms permit. Never merge different suffixes, packages, revisions or variants as the same product.
- Create/update a **Master Part candidate**, not a live sellable Product automatically. Staff confirms identity, package/variant, image match, source-use permission and category mapping before linking it to an existing Product or creating a new Product.
- Do not overwrite Mitra SKU, price, cost, stock, supplier terms, reorder level, publication state or internal product source with provider data.
- Do not set stock from a distributor's stock response. Mitra's in-stock/out-of-stock state must be derived only from the existing Mitra Stock/StockMovement/StockReservation records.
- Store source and verification metadata internally, but omit it from customer-facing UI/API unless a legal attribution or licence requires display. If attribution is mandatory, the record is not eligible for publication without a compliant presentation.
- Prefer direct official manufacturer image/document URLs. Do not download images or datasheets to the VPS. No image proxy, local cache, bulk scraping or binary commits.
- Where provider terms allow only link-out, store product/datasheet URLs and metadata; do not mirror content. Where rights are unclear, keep the candidate internal and require staff review.
- Implement import batches with preview, row-level validation, duplicate/conflict report, resumable idempotent execution, audit log and rollback/disable strategy. Never auto-publish imported candidates.
- Keep unknown specifications null/unknown; preserve original units and exact part-number strings. Validate category schema shape but do not treat it as engineering certification.

#### Pilot and acceptance gates

1. Build a source adapter contract and provider capability/terms matrix before credentials are requested.
2. Use a small manually selected pilot across passives, semiconductors, microcontrollers, sensors, connectors and modules. No 1,000-item bulk ingestion until exact-MPN matching, image accuracy and rights checks pass.
3. Measure exact-MPN match rate, field completeness, image-to-part match, datasheet reachability, duplicates, variant collisions and terms/permission status.
4. Verify that importing candidates creates no stock and no duplicate live Product; staff selection links the candidate to one canonical Product.
5. Verify that staff stock updates use the existing inventory receiving/ledger workflow and public availability reflects only Mitra's own inventory.
6. Verify that customer responses contain no internal source/provenance fields unless attribution is legally required.
7. No API account/key request, paid subscription, provider agreement, production data mutation, deployment or public publishing is authorized by this research entry. Obtain owner approval for provider onboarding and any terms requiring company acceptance.

#### Next implementation sequence

1. Inspect and document the existing Product, ProductDocument, external-resource, Stock and staff product-workspace models/UI at the current main SHA.
2. Design the minimal Master Part candidate/provider-import schema against the existing Product domain; avoid duplicate Product and media/file storage.
3. Implement a dry-run importer and review UI using fixtures only, with no external credentials or production data.
4. Add one provider adapter only after its terms and permissions are approved; then run a cross-category pilot.
5. Implement staff search/select/link and stock-only receiving workflow, with end-to-end tests.


### 2026-12-23 — Master Part Candidate schema, API and staff search/select UI implemented

Implemented on `main`:
- Prisma `MasterPartCandidate` model and PostgreSQL migration `20261223080000_add_master_part_candidates`.
- Exact manufacturer + normalized MPN composite uniqueness; provider record identity uniqueness; review status (PENDING/VERIFIED/REJECTED/LINKED); internal provider/source/licence metadata; structured specifications; optional image and datasheet URLs; optional link to the canonical BEOS Product.
- Staff API:
  - `GET /api/v1/products/master-library` — paginated search by manufacturer, MPN, model, category and component name.
  - `POST /api/v1/products/master-library` — protected provider/import upsert endpoint; new or refreshed candidates return to PENDING review.
  - `PATCH /api/v1/products/master-library/:candidateId/review` — manager-only verify/reject action.
  - `POST /api/v1/products/master-library/:candidateId/link` — links a VERIFIED candidate to an existing Product.
- Staff UI route: `/products/master-library`, linked from Product Catalogue. Shows product image preview, manufacturer/MPN, specifications, datasheet/source links, licence/review state, product search/selection and manager review controls.
- Linking fills only missing identity/technical fields. It does not alter SKU, selling/cost price, stock, reservations, purchase orders or stock ledger. It refuses mismatched manufacturer/MPN. An image is copied into the existing Product image URL only when licence status is APPROVED and a source product URL is present; images are never downloaded to the VPS.
- Added service tests covering rejection of unverified candidates and ensuring linking does not mutate price or stock data.

Important current boundary:
- This is the data model, protected API and staff review/search/link workflow. It does **not** yet connect Mouser/DigiKey/TrustedParts, import the first external dataset, or contain 1,000 populated candidates. No provider account, API key, production migration, production deployment, inventory update or public product publication was performed.
- Existing-product linking is implemented first. Creating a brand-new sellable Product still requires a company SKU and approved price/cost inputs; do not invent these values from a distributor feed.
- Next gate: validate Prisma schema/migration, API and web type checks, lint, unit/integration tests and production builds in CI. Then implement the first approved provider adapter in read-only/dry-run mode and import a small cross-category pilot.


### 2026-12-23 — Phase 1 catalogue privacy and public resource integration batch

Implemented on `main`:
- Refined the public product-detail response to omit internal image-source provider/name and source URL fields. The public detail page no longer renders internal source-record links; the optional approved attribution text remains available for legal attribution where required.
- Added a regression test proving internal image-source metadata is absent from the public product-detail query and response.
- Connected the existing public product-document list/download endpoints to the bilingual storefront product-detail page. Only documents explicitly marked public and attached to active, published products are listed; private files remain excluded by the existing service query.
- Added responsive document-resource styling and Nepali/English labels. The public resource UI uses the existing secure document-download endpoint rather than exposing storage keys or paths.
- Corrected the Master Part specification cast formatting after the first CI run identified the formatter's expected single-line form.

Current relevant commit:
- `16240618f6e40313a5a0f63e806cc28c5193b5a6` — latest `main` HEAD for this batch.

Integrated review findings / remaining Phase 1 gates:
- The existing Master Part Library schema, staff search/review/link API and staff UI are present, but the library is still empty. No manufacturer/distributor provider is connected, no external dataset has been ingested, and the 1,000-record acceptance gate is not met.
- Product documents currently attach existing workspace FileRecord objects. The new storefront integration does not duplicate files, but the external manufacturer URL/link-only resource workflow and external object-storage/CDN policy still need a dedicated review before large-scale product-resource ingestion.
- The public resource endpoint's existing access predicate is `isPublic=true` plus product `isActive=true` and `isPublished=true`; staff publishing remains server-protected by `products.manage`.
- The latest complete CI run on commit `3e93851aaff09aaee4c5e9d8a7fc4e21d53f6052` failed only because API Prettier lint expected the specification cast on one line. Prisma validation, web lint, both type checks, API and web unit tests, isolated migrations, API integration tests, both production builds and Compose validation passed in that run. A follow-up formatter correction and this integrated batch are now committed; the complete CI must be run against the new HEAD before this batch is accepted.
- No production deployment, production migration, external provider account/key creation, bulk import, inventory mutation or customer communication was performed.

Next sequence:
1. Run one complete CI against the integrated batch HEAD and fix any remaining failures as a group.
2. If green, perform the Phase 1 UAT/security review for staff publication, private-file denial, bilingual resource rendering, and public DTO redaction.
3. Decide/approve the first lawful provider integration and external resource hosting model before connecting credentials or ingesting manufacturer content.
4. Complete the product category/specification filter and lifecycle-management gaps, then formally close Phase 1 before Phase 2 inventory/procurement work.


- Additional Phase 1 lifecycle slice in the same batch:
  - Removed `isActive` from the general product-edit DTO so product writers cannot deactivate products through the ordinary edit endpoint.
  - Added a dedicated manager-only `PATCH /api/v1/products/:id/active` endpoint guarded by `products.manage`.
  - Deactivation automatically unpublishes the product; reactivation leaves it as a draft and never republishes automatically.
  - Added audit events and service tests for both directions.
  - Added manager activation/deactivation controls to the staff product register.


### 2026-12-23 — Category-aware specification coverage expansion

- Expanded the existing category specification validator for transistors/BJTs, integrated circuits, connectors, relays, LEDs, switches, motor drivers and development boards.
- Added positive and negative validation tests for representative electrical ratings, interface lists and connector pin counts.
- Preserved the draft workflow: missing fields remain allowed; manufacturer-specific extension keys remain accepted; validation checks data shape/positive numeric values and is not an engineering certification.
- No product records, stock, prices, provider credentials or production data were changed.
- CI for the parent commit dd50d7137d6a0d3ff024f865cd86cc6568684e67 was still running when this slice was prepared; this new slice requires its own complete CI run before acceptance.


### 2026-12-23 — Product cost privacy and accounting boundary

- Made product cost price nullable so Stock/Sales staff can create and maintain public catalogue details without inventing a cost value; migration only drops the database NOT NULL constraint.
- Added server-side permission checks: only `accounting.write` can set/change cost price; only `accounting.read` can receive it in staff product list/detail and mutation responses.
- Public storefront responses continue to select only sale price and never include cost price or supplier/source internals.
- Product workspace hides cost-price entry from unauthorized staff and omits it from API payloads; accounting users can enter it.
- Added service tests for denying unauthorized cost writes and allowing accounting-authorized cost access.
- Migration and code require complete CI and security/UAT verification before production rollout.


### 2026-12-23 — Specialist agent handoffs and live commerce context

- Added an internal Agentic Workspace with permission-filtered specialist registry, task submission, recent task history and result provenance.
- Product-aware agents now receive live catalogue, published sale price, stock-on-hand, active reservations, computed availability and (for procurement) supplier catalogue links. Cost price is only selected for the Pricing Agent when the user has `accounting.read`.
- The Orchestrator routes matching requests to up to four permitted specialist agents, creates child tasks linked to the parent task, and synthesises their results. Handoffs are advisory only.
- No stock mutation, price changes, purchase order placement, payments, publication or external messages are enabled. Human approval remains mandatory for such actions.

### 2026-12-23 — Permission-scoped business records for agents

- Extended Sales and Customer Support agents with recent order status, payment status, order totals and item summaries; customer names are included only when the user also has `customers.read`.
- Extended Finance and Business Analyst agents with recent invoices and expenses, filtered to the user's assigned branch when one is present and gated by `accounting.read`.
- Extended Lead Research with recent enquiry qualification context while excluding enquiry email addresses, IP hashes and user-agent metadata from the model context.
- Added these records to the Agent API result and workspace UI so staff can see the evidence supplied to the model.
- These integrations are read-only; no invoices, payments, orders, enquiries or external communications are changed by agents.
- Full CI and RBAC/data-isolation verification remain required before this batch is accepted.

### 2026-12-23 — Scoped project execution context for specialist agents

- Engineering Assistant, Manufacturing/R&D and Business Analyst can now use project records visible to the requesting employee: project managers and assigned members only, unless the user has project-wide management permission (still limited to their branch when assigned).
- Context includes project status/priority, planned dates, milestones and work tasks.
- Project budget lines and project expenses are included only when the requester also has `projects.finance`.
- Agent Workspace shows the projects supplied as evidence. No project, milestone, task, budget or expense records are mutated.
- Complete CI, authorization tests and UAT remain required before acceptance.

---

## 14. Owner-approved catalogue execution reset — 2026-12-25

**This section is the current execution authority for the public electronic-components catalogue.** If older catalogue notes below describe supplier API onboarding as the next step, this section supersedes that sequence. Historical implementation notes remain for traceability; they are not current instructions.

### 14.1 Owner's confirmed direction

- First update and commit this roadmap; only then execute work in the documented order.
- Use the simple, batch-oriented catalogue workflow previously used for the B&B Machinery catalogue: collect structured product facts from public manufacturer and supplier product pages, datasheets and other lawful public sources; normalize them into one consistent catalogue format; review; then bulk upload.
- Do **not** make supplier API integrations, API keys, OAuth, developer accounts or provider onboarding a prerequisite. Do not continue expanding the supplier-API lookup feature as the main data acquisition path. Existing code may be retained only where it provides reusable review, source, media-rights or import functionality.
- Do not assume that every public webpage grants republication rights. Follow the source's terms and applicable rights. Where reuse permission is unclear, keep the record internal or link to the source; do not publish the image/content as Mitra-owned media.
- Never invent product images, descriptions, electrical specifications, datasheets, prices, stock or verification. Unknown fields remain blank/unknown.
- Preserve the existing 1,073 catalogue records. Enrich and correct them; do not delete or replace the dataset as a shortcut.
- Keep the two data domains separate:
  - Supabase project `mitra-public-catalogue`: public catalogue identity, descriptions, specifications, approved image/document references, source and rights metadata, publication state.
  - Azure VPS / BEOS PostgreSQL: private stock/inventory, Mitra selling price, cost, orders, customers, quotations, accounting, RBAC and operational records.
- Public Shop reads public catalogue data from Supabase. Price and stock shown for purchase must come from the authoritative private BEOS operational data and must never be inferred from distributor offers.
- Staff should not have to manually author manufacturer descriptions/specifications or upload an image for each known part. Their routine operational work should remain simple: search/select the exact part, then maintain Mitra's own stock and selling-price fields through the authorized workflow.

### 14.2 Verified starting position — 2026-12-25

Supabase project `mitra-public-catalogue` was audited with the following snapshot:

| Measure | Observed |
|---|---:|
| Existing catalogue product records | 1,073 |
| Published flag | 1,073 |
| Records with `verified_at` | 0 |
| Records with `image_url` | 0 |
| Records with `unit_price` | 0 |
| Records with a datasheet URL | 535 |

Interpretation:
- These are existing catalogue directory records, **not 1,073 verified, image-complete, priced or sale-ready products**.
- They may be browsable as directory entries only when the public page clearly represents their actual data completeness and does not imply verified purchase availability.
- A published flag alone must not be treated as engineering verification, image-rights approval, stock availability or permission to purchase.
- Current priority is to make real images and useful product details visible on the public Shop without fabricating missing data.
- Re-run the audit before each major import so progress numbers are based on current database state, not this historical snapshot.

### 14.3 Canonical product data template

Maintain one versioned CSV/XLSX template for all sources. One row represents one exact manufacturer part/variant.

Required identity fields:
- `manufacturer`
- `mpn` (exact manufacturer part number; preserve suffixes, package and revision)
- `name`
- `category`

Enrichment fields (leave blank if unavailable):
- `brand`, `model`, `product_type`, `description`
- `specifications` (valid JSON object with original units and explicit values)
- `image_url`, `image_source_name`, `image_source_url`, `image_licence_status`
- `datasheet_url`
- `source_provider`, `source_url`, `source_record_id`
- `verification_status`, `review_notes`

Rules:
- Manufacturer + exact MPN is the deduplication identity. Do not merge package, suffix, voltage, temperature, revision or other variants merely because their base part number looks similar.
- Use canonical categories and category-appropriate specifications. Preserve source units; do not silently convert or round ratings.
- Keep a source URL for each sourced record. Keep image provenance and rights status separately from general product provenance.
- Image rights values must distinguish at least UNKNOWN, REVIEW_REQUIRED, APPROVED, LINK_ONLY and REJECTED. Only APPROVED images may be rendered as Mitra-hosted/reused catalogue images. LINK_ONLY may be presented as a source link where legally and technically appropriate.
- A datasheet URL is not proof that every field in a record is correct; verify exact MPN/revision in the document before using its values.
- No public sale price or Mitra stock is imported from a manufacturer/distributor source.

### 14.4 Source and collection policy

Preferred source order:
1. Manufacturer's official product page and official datasheet.
2. Established distributor's public product page for missing catalogue attributes or a discoverable manufacturer reference.
3. Other reliable public sources only when the exact MPN and variant can be independently matched.

Collection method:
- Start with public pages and downloadable manufacturer catalogues/datasheets. Use a repeatable research-and-import workflow and batch processing; do not build a new provider API integration merely to collect the catalogue.
- Public-page collection may be manual or automated only where the site's terms, robots policy, rate limits and applicable law allow it. Do not bypass login, paywalls, bot protections or access controls.
- Prefer direct manufacturer image/document references when reuse is permitted. If permission is not clear, retain a source link and keep the image unpublished.
- Never use search thumbnails, generic stock images, image-gen output, visually similar parts or guessed image URLs as product images.
- Record the source page and review outcome so errors and takedown requests can be traced.

### 14.5 Ordered delivery work packages

Work strictly in this order. Do not skip to bulk upload before the preceding gate is met.

**WP-0 — Roadmap and baseline**
- This owner-approved execution reset is committed before implementation.
- Re-read this section before each catalogue work batch.
- Confirm latest `main`, inspect the current catalogue import/review code and public Shop integration, and record the exact starting commit.
- Re-run the live catalogue counts and completeness audit; retain the result as a dated execution-log entry.
- Identify reusable code and unnecessary supplier-API UI separately. Do not remove working import/review/media-rights functionality just because it was originally added beside an API feature.
- Exit: roadmap is committed; current data and code baseline are recorded; no production data changed.

**WP-1 — Final schema, taxonomy and template**
- Inspect the actual Supabase tables, constraints, RLS, storage bucket and current CSV/XLSX bulk-upload endpoint.
- Finalize category/subcategory taxonomy and field mapping against the existing tables; do not create duplicate tables or fields without a demonstrated gap.
- Create a downloadable CSV template and a matching XLSX template if the current upload workflow supports it; document accepted headers, examples and validation.
- Make unknown/optional data valid and preserve existing records.
- Exit: one approved import format maps deterministically to existing candidate/product records; template and validation are tested.

**WP-2 — Existing 1,073-record audit and cleanup plan**
- Export or page through all existing records without deleting them.
- Classify each row: identity incomplete, duplicate/conflict, description missing, specifications missing, datasheet missing, image missing, image-rights unknown, review required, ready for public directory, or eligible for verified publication.
- Identify exact-MPN variants and category mismatches for human review.
- Produce counts and a prioritized batch manifest. Do not mass-mark records verified or change publication status to make counts look complete.
- Exit: all existing rows are accounted for in an auditable manifest; any corrections are reversible.

**WP-3 — Public-source enrichment batches**
- Enrich records in small resumable batches, prioritized by common components and categories with high customer value.
- For each item, confirm exact manufacturer + MPN; collect description, category, specifications, official datasheet, image reference and source metadata where available.
- Validate image-to-part matching and rights separately. Missing image rights means no public image.
- Save batch output to the canonical CSV/XLSX format; do not upload unreviewed research directly to published products.
- Exit: each batch has a source trail, row-level outcome, duplicate report and review state.

**WP-4 — Quality review and import preparation**
- Validate required identity, exact MPN, JSON specifications, HTTPS source URLs, datasheet/MPN match, image match and rights status.
- Detect duplicates against both the file and Supabase using normalized manufacturer + MPN while preserving exact original strings.
- Separate accepted, needs-review, rejected and duplicate rows; never silently discard conflicts.
- Produce a batch summary: attempted, accepted, updated, skipped, duplicate, rejected, image-approved, datasheet-verified and unresolved counts.
- Exit: a reviewed, idempotent upload file and explicit batch report are ready.

**WP-5 — Supabase bulk upload**
- Upload only the reviewed batch to `mitra_catalogue_candidates` / `mitra_catalogue_products` through the existing secure bulk-import path.
- Preserve all existing records; use deterministic upsert/deduplication and bounded batches.
- Do not automatically mark candidates verified or publish images whose rights are not APPROVED.
- Verify inserted/updated counts, row samples, RLS behavior and storage references after every batch.
- Exit: database counts match the batch report; no duplicate rows or accidental publication; errors are recorded for retry.

**WP-6 — Public Shop catalogue display**
- Ensure all legitimate directory records can be browsed with clear completeness labels and category/search filters.
- Product cards/details show the real image only when its rights state allows publication; otherwise show a neutral no-image state, not a generated or guessed substitute.
- Show product name, manufacturer, MPN, category, available specifications and datasheet link where present.
- Keep source/rights review metadata private unless a source licence explicitly requires public attribution.
- Never display a blank/unknown price as zero or fabricate stock. Disable Add to Cart/Buy Now unless the exact canonical Product has an approved, positive NPR selling price and available Mitra inventory, rechecked server-side.
- Exit: public Shop shows accurate product information and honest availability; incomplete records remain discoverable without false purchase claims.

**WP-7 — Staff operating workflow**
- Staff can search by manufacturer, MPN, model, name and category; select the exact part and maintain Mitra's own price/stock through existing permissions and inventory ledger.
- Staff must not be required to rewrite imported technical details or manage supplier API credentials.
- Keep review controls for correcting product identity, specs, image rights, datasheet and publication status.
- Exit: routine staff workflow is search/select/update Mitra commercial fields; all changes are authorized and audited.

**WP-8 — Integrated review and release readiness**
- Review end-to-end: source → template → validation → candidate review → Supabase → public Shop → private inventory/price → checkout guard.
- Test duplicate imports, partial rows, invalid URLs, wrong MPN datasheets, unapproved images, RLS denial, retry/resume, pagination and mobile storefront.
- Run integrated lint, type checks, unit/integration tests, migration checks and production builds as a parallel quality process. CI failures are fixed, but they must not cause unrelated feature work to stop; continue other approved WP tasks while checks run.
- Update this roadmap with exact commit, batch IDs, data counts, files, tests and remaining gaps.
- Production deployment, production migrations and public data release remain separate actions requiring explicit owner approval.

### 14.6 Execution rules from now on

1. **Roadmap first:** before a new feature or data batch, update this roadmap if scope, order, acceptance criteria or status changes; commit that update before implementing the changed work.
2. **Follow the sequence:** work only on the earliest incomplete work package unless a dependency or owner-approved change is documented.
3. **Batch development:** implement a cohesive batch, perform integrated review, run one complete CI cycle for the batch, and record the result. Do not run CI after every tiny edit.
4. **CI is quality control, not the product objective:** keep building approved features while CI runs; do not wait idle for CI unless a failure blocks safe work on the affected code.
5. **No repeated confirmation:** continue within this approved scope without asking the owner to re-approve already-decided steps.
6. **No silent scope drift:** supplier APIs are optional future integrations only if the owner later approves a clear business need; they are not the catalogue collection plan.
7. **No false completion:** distinguish implemented, imported, reviewed, verified, published and sale-ready counts. Record evidence and limitations.
8. **No production action:** do not deploy, run production migrations, modify live stock/prices/orders, or publicly release unreviewed data without explicit approval.

### 14.7 Immediate next task

Start WP-0 after this roadmap commit:
1. Re-read the committed roadmap and confirm the new section is on `main`.
2. Inspect the current live Supabase catalogue and current bulk-upload/public-Shop code.
3. Record a fresh dated baseline and identify the smallest WP-1 changes needed.
4. Do not perform the bulk upload yet. The next deliverable is the tested canonical CSV/XLSX template and data-quality rules.

### 2026-12-25 — Roadmap execution reset committed

- This section supersedes older supplier-API-first catalogue instructions.
- The owner-approved workflow is public-source research → canonical CSV/XLSX → validation/review → bounded Supabase bulk upload → accurate public Shop display.
- No product data was uploaded and no production system was changed by this roadmap update.

### 2026-12-25 — WP-0 baseline audit completed

Roadmap commit verified on `main`:
- Roadmap reset commit: `6dc8be40d4544cb99a26af7275ddadf0cea2d313`.
- The new Section 14 is present in the committed file.
- No product data, production application, stock, selling prices or production configuration was changed by the roadmap commit.

Fresh read-only Supabase audit (project `mitra-public-catalogue`, ref `gvtuuxbxpmzllqjoqyzh`):
- `mitra_catalogue_candidates`: 1,073 rows; RLS enabled.
- `mitra_catalogue_products`: 1,073 rows; RLS enabled.
- `mitra_catalogue_products`: 1,073 published; 0 verified; 0 with image URL; 0 with unit price; 535 with datasheet URL; 0 with image licence marked APPROVED.
- This confirms the Section 14.2 snapshot. The existing published flag must not be interpreted as verification or image permission.

Code inspection at `main` commit `6dc8be40d4544cb99a26af7275ddadf0cea2d313`:
- Existing bulk upload: `apps/api/src/products/catalogue-upload.service.ts`; CSV/XLSX, 10 MB limit, 5,000-row limit, required Manufacturer/MPN/Name/Category, optional descriptions/specifications/image/datasheet/source fields, duplicate checks and HTTPS URL validation.
- Existing admin UI: `apps/web/src/components/products/master-part-library-workspace.tsx`; bulk upload and a CSV download link already exist. The current template is only a one-line header, so it is not yet a usable data-collection workbook.
- Existing template: `apps/web/public/templates/mitra-catalogue-template.csv`; currently contains only `manufacturer,mpn,name,category,brand,model,description,productType,imageUrl,datasheetUrl,specifications,sourceProvider,sourceUrl,licenceStatus`.
- Uploads enter Supabase `mitra_catalogue_candidates` as PENDING and then call the VPS candidate mirror/import service. That mirror currently scans all pending Supabase candidates in pages, not only the rows inserted by the current upload; WP-1 must assess and correct this behavior safely before large repeated imports.
- Existing public Shop integration: `apps/api/src/products/public-catalogue-reader.ts` reads published Supabase catalogue metadata using the public anon key and merges exact manufacturer+MPN matches with BEOS operational Product records. Unmapped catalogue records are represented as not-stocked and unverified; mapped products retain BEOS operational price/stock. Images are returned only when image licence status is APPROVED.
- Current public storefront: `apps/web/src/components/storefront/storefront.tsx`; it already has search, category and specification filters, pagination, image placeholder, product detail navigation and purchase/quote actions. The live catalogue currently has no image URLs, so no real product photos can appear yet.
- Supplier API search UI remains present in the Master Library. It is not the approved collection workflow and must be de-emphasized or removed from the active staff workflow in a later focused change; retain reusable candidate review, image preview, source and rights controls.

WP-0 exit assessment:
- **Completed:** roadmap committed and verified; fresh database baseline captured; relevant upload, mirror/import, template, and public Shop code paths identified.
- **Not done:** no product data has been collected or uploaded; no existing record has been changed; no production deployment occurred.

### WP-1 — next approved work

1. Define the canonical CSV header set and a human-usable sample/template with clear instructions and blank unknown values.
2. Add a matching XLSX template if it can be done without introducing an unnecessary dependency; otherwise CSV remains the canonical format.
3. Extend the upload parser and candidate schema mapping only for fields genuinely missing from the current pipeline, especially distinct image-source provenance versus general product-source URL.
4. Ensure image rights are stored separately and consistently; only APPROVED may render an image publicly. UNKNOWN/REVIEW_REQUIRED/RESTRICTED must never be treated as approved.
5. Make candidate mirroring incremental/idempotent so a new batch does not needlessly rescan every pending row, while preserving already reviewed VPS candidates.
6. Remove or hide the supplier API lookup panel from the normal data-collection path; keep the manual/bulk upload, candidate review and link workflow.
7. Add tests for template headers, blank optional fields, image-source provenance, duplicate handling, rights status and incremental mirroring.
8. Exit only when the downloadable template, upload parser, Supabase candidate mapping and VPS review queue agree on the same documented field mapping.

Do not begin WP-2/large-scale product collection or upload until WP-1 is implemented and verified.


### 2026-12-25 — WP-1 implementation committed; validation pending

- Expanded the canonical CSV template with separate product-source and image-source fields, source record ID and technical specifications.
- Added `docs/MITRA_CATALOGUE_IMPORT_GUIDE.md` with field definitions, initial category paths, exact-MPN matching rules, source requirements and image-rights rules.
- Extended the Supabase candidate → VPS review-queue mapping to retain image source name and image source page independently from the product-facts source.
- Added `REVIEW_REQUIRED` as a candidate image-rights state. Only `APPROVED` with exact image URL, image source name and image source page may be applied to a BEOS Product and synchronized to the public catalogue.
- Changed a bulk upload to mirror only newly inserted Supabase candidate IDs into the VPS review queue. It no longer rescans all pending Supabase candidates on every upload. The existing manual pending-import action remains as a recovery/backfill operation.
- Removed the supplier API lookup panel from the normal Master Library staff workflow. Existing backend API code is retained but is not the approved catalogue collection path.
- Added Supabase and VPS migration files for the candidate image-provenance columns and the `REVIEW_REQUIRED` state. These are repository files only; **neither migration has been applied to a database**.
- Added tests for ID-scoped candidate mirroring and exact image-source matching. Full CI validation is pending.
- No product rows were uploaded or modified. No production migration or deployment was run.
- WP-1 remains **in progress** until CI confirms API tests, Prisma schema/client, web lint/type checks and builds. Then apply the two migrations through the controlled release process, verify schema and uploader behavior, and close WP-1 before WP-2.


### 2026-12-25 — WP-1 integrated review and fresh catalogue baseline

Latest implementation HEAD before this roadmap update: `db18184496d67a79ef6c1f909e027b1ee10f12c5`.

Fresh read-only audit of `mitra_catalogue_products`:
- Total records: 1,073.
- Required identity fields missing: manufacturer 0; MPN 0; name 0; category 0.
- Descriptions missing: 0.
- Records with a datasheet URL: 535.
- Records with an image URL: 0.
- Records with `verified_at`: 0.
- Records with a unit price: 0.
- Records with `image_licence_status='APPROVED'`: 0.
- All 1,073 still have `is_published=true`; this remains a directory visibility flag, not proof of verification or sale readiness.

WP-1 integrated review:
- Canonical CSV now includes independent product and image source fields. A collection guide explains exact MPN, HTTPS source, category, specifications and rights handling.
- Upload requires an HTTPS product `sourceUrl`; any `imageUrl` requires separate image-source name and HTTPS image-source URL. New candidates remain PENDING.
- The normal staff data-collection UI no longer promotes supplier API search; the existing backend provider code has not been expanded.
- Incremental Supabase-to-VPS mirroring uses inserted candidate IDs. A paging correction and a 300-ID regression test cover batches larger than the 250-row API page.
- Supabase candidate and VPS review-queue migration files add image provenance fields; Supabase also accepts `REVIEW_REQUIRED`. These migrations have only been exercised by the isolated CI migration job; **they have not been applied to production Supabase or the VPS database**.
- The first integrated CI attempt (#501) failed API lint and two new upload tests. Formatting corrections were committed, and the two tests were corrected to assert the structured `BadRequestException` response rather than expecting the issue text as the Error message. The corrected test is in HEAD `db18184496d67a79ef6c1f909e027b1ee10f12c5`; run #503 is queued. Do not treat WP-1 as fully verified until a complete run on this HEAD succeeds.
- No catalogue records were inserted, updated, deleted, verified or unpublished. No production migration or deployment was run.

WP-1 status: **implementation complete; final CI verification pending; production migration/release separately gated**.

Next: once CI passes, WP-1's code/template exit gate is complete. Proceed to WP-2 with a read-only, reversible 1,073-row audit manifest; do not upload or mass-update records. WP-2 must report duplicates, category distribution, specification completeness and prioritized enrichment batches.


### 2026-12-25 — WP-2 read-only audit and WP-3 source pilot prepared

#### WP-2 audit findings (1,073 existing records)

- 1,073/1,073 have manufacturer, exact MPN, name and category.
- No duplicate groups were found after lower-case/whitespace normalization of manufacturer + MPN.
- 1,073/1,073 descriptions are non-empty but only 11–32 characters (median 29); these are not useful full product descriptions.
- 1,073/1,073 have exactly five specification keys: `family`, `footprint`, `source_snapshot`, `source_part_status`, `digikey_part_number`. These are catalogue/EDA metadata, not the electrical/technical specifications customers need.
- 535 have a datasheet URL; 538 do not. URL presence is not verification of exact MPN/revision or reachability.
- 0 have an image URL; 0 have image rights status APPROVED; 0 have `verified_at`; 0 have a unit price.
- All 1,073 have `is_published=true` and candidate `review_status=PENDING`. The published flag means directory visibility only; none is sale-ready.
- Source provider on all existing rows is `Digi-Key KiCad Library (CC BY-SA 4.0)`; `source_snapshot` is `2022-02-02`. Do not describe the snapshot or source lifecycle values as current stock or current availability.
- Category distribution: Power electronics 356; Semiconductors 174; Connectors 109; Communication & RF 103; Optoelectronics 95; Sensors 92; Displays & HMI 33; Passives 29; Protection 29; Test & measurement 22; Robotics & automation 13; PCB & prototyping 12; Development boards 3; Batteries & energy 2; Materials & accessories 1.

Audit artefacts prepared (read-only; no catalogue rows changed):
- `docs/catalogue-audit/2026-12-25-existing-1073-audit.md`
- `docs/catalogue-audit/2026-12-25-existing-1073-manifest.csv` (all 1,073 IDs and audit flags)
- `docs/catalogue-audit/2026-12-25-priority-enrichment-pilot.md`
- `docs/catalogue-audit/2026-12-25-priority-enrichment-pilot.csv` (7 exact-MPN source research examples; no image URLs, prices or stock)

#### New prerequisite discovered before WP-3 upload

The existing bulk uploader uses `resolution=ignore-duplicates`. All seven pilot MPNs already exist, so re-uploading the richer manufacturer data would skip them instead of enriching the existing candidate records. **Do not upload the pilot yet.**

Add WP-1.2 / WP-3 prerequisite: a safe batch merge path for existing candidates:
- Match normalized manufacturer + exact MPN only.
- Insert genuinely new records.
- Enrich only existing `PENDING` candidates; preserve VERIFIED, REJECTED and LINKED records without modification.
- Merge new technical specification keys without deleting existing keys; retain exact source URLs and lifecycle status.
- Upgrade a short description only when the incoming manufacturer-sourced description is more informative; never invent missing values.
- Do not change candidate review state or auto-approve image rights. Any new image remains REVIEW_REQUIRED until a separate reviewer approves it.
- Return row-level counts: inserted, enriched, unchanged, and preserved.
- Test both small and multi-page batches, duplicate MPNs, and reviewed-record protection.

#### Production migration boundary

The live `mitra_catalogue_candidates` table currently lacks `image_source_name` and `image_source_url`; the migration adding them exists in the repository and has passed the isolated CI migration step only. The migration has **not** been applied to production Supabase or the VPS database. No bulk upload using these new fields may be run until the additive migration is explicitly approved and applied through the controlled release process.

#### Priority source pilot — review notes

The seven-row draft includes exact-MPN manufacturer source references for ADXL345BCCZ, 74HC595D,118, ESP32-WROOM-32, L293D, PCA9685PW,112, ATMEGA328P-AU and WIZ820IO. Lifecycle findings are material: ESP32-WROOM-32 is NRND; PCA9685PW,112 is EOL even though the base PCA9685 family remains active; ATMEGA328P is NRND; WIZ820io is not recommended for new designs and support has ended. Keep these distinctions attached to the exact MPN, not just the base family.

No image URL is included in this pilot. Manufacturer pages displaying an image do not automatically grant Mitra permission to copy, host, hotlink or republish it. Image URLs must remain blank until rights are documented; a generic or similar-looking image must never be presented as the exact component.

#### Current validation state

- Latest implementation HEAD before this roadmap update: `4bf0fd973f64fddce9b66ff84e46c44657979c1f`.
- CI run #508 passed Prisma, API/web lint/type-check, API/web unit tests, isolated migrations, API integration tests and both production builds, but failed API lint on three final issues.
- The three issues have been corrected in the current HEAD; the complete CI run for this HEAD is pending.
- No production migration, catalogue upload or deployment has been run.

WP-2 status: **read-only audit complete; manifest and source pilot ready for repository commit**.
WP-3 status: **blocked on safe pending-candidate merge and approved production schema migration**.

### 2026-12-25 — WP-3 safe pending-candidate enrichment implemented; release gate pending

- Rechecked the live Supabase catalogue: 1,073 candidates and 1,073 directory records; 535 datasheet links; 0 image URLs; 0 approved image rights; 0 verified candidates; 0 sale prices. All candidates remain PENDING. The directory `is_published` flag is not verification or sale readiness.
- Confirmed the 1,073-row audit manifest and seven-part exact-MPN manufacturer-source pilot are committed. The pilot intentionally has no image URLs because visible manufacturer imagery does not itself establish reuse permission.
- Implemented safe re-import merge in `apps/api/src/products/catalogue-upload.service.ts`: match normalized manufacturer + exact MPN; insert new candidates; enrich only PENDING candidates; preserve reviewed candidates; retain existing specification keys; improve generic descriptions only with richer source content; keep image rights in REVIEW_REQUIRED unless explicitly link-only/restricted; and scope VPS review-queue mirroring to affected candidate IDs.
- Added regression coverage for pending enrichment, reviewed-record protection, stale source-record-ID clearing and upload request typing. Current main head: `61ff710a6538684c270edca6dd7e39b48a9ddb44`.
- GitHub Actions validation run #517 for this head is still in progress. Prisma validation, API/web lint and type checks, API/web unit tests, and isolated migration steps have passed; API integration tests are running and production builds/Compose validation remain pending. Do not mark WP-1/WP-3 complete until the whole run succeeds.
- Live Supabase schema still lacks candidate `image_source_name` and `image_source_url`; additive migrations are committed and passed isolated CI only. They have not been applied to production Supabase or the VPS database. No production data, image rights, stock, prices, publication state, or deployment was changed.
- **Next:** finish CI run #517; if green, proceed with the next bounded manufacturer-source enrichment batch using the canonical CSV and exact-MPN review. Keep images blank unless reuse rights are established. Production migration and upload remain gated and must not be run implicitly.

### 2026-12-26 — Manufacturer-source enrichment batch 03 prepared; CI and production gates tracked

- Added six exact-MPN research records matched to existing PENDING candidates: ON Semiconductor LM358N and LM358AN; ON Semiconductor 2N3904BU and 2N3906BU; Infineon IRF540NPBF; Espressif ESP32-WROOM-32.
- Added `docs/catalogue-audit/2026-12-26-enrichment-batch-03.csv` and its evidence report. Exact ordering codes, packages and key specifications were checked against official manufacturer pages/datasheets. LM358N and LM358AN remain distinct grades; ESP32-WROOM-32 is explicitly NRND; IRF540NPBF ratings retain their stated test conditions.
- No image URLs, licence approvals, supplier offers, Mitra stock, or selling prices were invented. The six records are research/import drafts only; they have not been uploaded to Supabase, approved, or published.
- Fixed the remaining Prettier formatting in `apps/api/src/products/catalogue-upload.service.spec.ts` at commit `164bb37859891003c9310f644e6c67de8c13161c`. CI #521 showed all validation steps except API lint passed; lint still failed only on formatting. CI #522 is validating the formatting correction. Documentation batch commits then started CI #524; use the newest run for final release status.
- The live catalogue remains gated from production mutation: additive image-provenance migrations have not been applied to production Supabase/VPS, and no catalogue batch has been uploaded. No production prices, stock, image rights, verification, publication state, or deployment were changed.
- **Next:** finish the latest complete CI run; then continue exact-MPN enrichment in bounded batches, and only after explicit release approval apply the additive production migration and upload reviewed batches. Image rights remain UNKNOWN until separately established.

### 2026-12-26 — Legacy candidate image-rights correction added; production still gated

- Read-only Supabase audit found 1,073/1,073 catalogue product-directory rows have no image URL, 0 have approved image rights in `mitra_catalogue_products.image_licence_status`, and 1,073 have the directory `is_published` flag. Directory visibility is not a sale-readiness or image-rights approval.
- Separately, all 1,073 `mitra_catalogue_candidates` have legacy `licence_status='APPROVED'` while their image URLs are blank. The importer already downgrades image-less incoming `APPROVED` values to `UNKNOWN`; existing rows were never normalized. This legacy state must not be treated as image permission.
- Added migration `202612260001_correct_legacy_candidate_image_rights.sql`: image-less candidates become `UNKNOWN`; image-bearing candidates with incomplete image provenance become `REVIEW_REQUIRED`; explicit `LINK_ONLY`, `RESTRICTED`, and already-review-required states are preserved. It does not alter images, review status, publication, stock, or prices.
- Batch 03 correction: the exact 2N3904BU manufacturer datasheet is now linked; TO-92 package power dissipation is recorded as 625 mW, not the higher family-page figure. No image rights or sale data are asserted.
- CI #522 is validating the formatting fix; #527 was queued for the batch-03 evidence updates. This migration commit will be validated by the newest workflow run. No production Supabase migration has been applied.
- **Next:** confirm latest complete CI; only then request/obtain explicit approval before applying the additive schema and rights-normalization migrations to production. Upload and publication remain separate gated steps.


### 2026-12-26 — Manufacturer-source enrichment batch 04 prepared; production gates unchanged

- Added three exact-MPN research records matched to existing PENDING candidates: Analog Devices AD8302ARUZ; Semtech SX1276IMLTRT; Microchip ATWINC1500-MR210PB.
- AD8302ARUZ is the exact 14-lead TSSOP RU-14 orderable variant; ADI marks the AD8302 family recommended for new designs. No distributor price/stock is imported.
- SX1276IMLTRT is explicitly listed by Semtech as the QFN-28 order code. The official product page confirms LoRa/FSK-family features and the order code. Its existing candidate datasheet URL appears to be an errata document, not the full datasheet; do not present it as the datasheet until replaced with the exact official PDF.
- ATWINC1500-MR210PB is a 28-pin certified Wi-Fi module with 4 Mb flash and PCB antenna. Microchip labels ATWINC1500 a legacy device with limited support while separately showing status In Production; preserve both facts rather than calling it NRND or discontinued.
- No image URLs, image permissions, supplier offers, prices, stock, verification, or publication approvals were added. This is a repository research/import draft only.
- CI #528 passed on `e5648de`. Production Supabase migration inventory still shows only the four earlier migrations; the two candidate image-provenance/rights migrations remain unapplied. Production data and deployment were not changed.
- **Next:** continue exact-MPN batches and resolve the SX1276 datasheet URL; before the first production upload, obtain explicit approval for the two ordered additive migrations, then run post-migration schema/count checks. Upload, candidate review, product publication, and image-rights approval remain separate gates.
