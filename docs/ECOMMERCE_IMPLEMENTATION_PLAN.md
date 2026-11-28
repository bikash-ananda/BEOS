# E-commerce Implementation Plan

**Product:** MITRA E-commerce for Bikash Engineering Pvt. Ltd.  
**Repository:** Existing BEOS repository (legacy repository/package identifiers are retained)  
**Target branch:** `main` only  
**Status:** Planning baseline; implementation starts after the existing code audit.

## 1. Business purpose and scope

Build one practical commerce platform for Bikash Engineering Pvt. Ltd., a Nepal-based engineering and technology company that designs, develops, manufactures, supplies, and sells electronic hardware, devices, components, software, and engineering solutions in Nepal and internationally.

The platform must support:
- Products manufactured or assembled by Bikash Engineering.
- Electronic components, modules, instruments, devices, tools, and related goods sourced from Nepal and international suppliers.
- B2C product sales and B2B/business procurement enquiries, quotations, and orders.
- Engineering, hardware, software, manufacturing, integration, and technical service enquiries as a connected sales channel.
- Nepal domestic sales first, with international customer, currency, shipping, tax, and export workflows added in a controlled sequence.
- Internal operations for catalogue, pricing, stock, purchasing, orders, payments, fulfilment, warranty, returns, and customer support.
- AI assistance for customer discovery, lead research, product/supplier research, enquiry triage, quotation preparation, and routine support under role permissions and approval rules.

This is a company-owned commerce channel, not a third-party marketplace. External sellers must not independently register and publish products. Suppliers are managed as company procurement records. Customer access is limited to commerce workflows.

## 2. Delivery principles

1. Audit before building: inspect the current repository and reuse functioning modules and UI.
2. No duplicate implementation: extend existing Product, Inventory, Customer, Sales, Accounting, File, Notification, and RBAC capabilities where they are suitable.
3. One source of truth: products, stock, customers, orders, invoices, and payments must be persisted and linked; avoid duplicated shadow records.
4. Backend authority: validate permissions, prices, stock, discounts, tax, order state, and payment state on the server.
5. Traceability: record stock movements, price changes, order transitions, refunds, approvals, and AI-assisted actions in an audit trail.
6. Safe automation: agents may research, classify, draft, and recommend; commitments, outbound communications, discounts outside policy, refunds, and financial or destructive actions require authorization/approval.
7. Keep the existing Next.js, NestJS, PostgreSQL, Prisma, and pnpm modular monolith. Do not introduce microservices or a new commerce stack without demonstrated need.
8. All repository changes go directly to `main`. Do not create development branches or new pull requests. Do not merge or deploy to production without explicit authorization.
9. Never use demo data as production fallback. Include loading, empty, error, denied, and success states.
10. Implement in small, complete, testable slices. Do not claim a phase complete based on schema-only work or placeholder screens.

## 3. Phases and acceptance criteria

### Phase 0 — Existing system audit and baseline
- Inventory current routes, UI components, API modules, Prisma models/migrations, permissions, tests, and documentation related to products, inventory, suppliers, customers, sales, quotations, orders, invoices, payments, shipping, and support.
- Identify implemented, partial, schema-only, orphaned, broken, and missing capabilities.
- Reproduce current build/test/lint/typecheck failures using available CI or a controlled local environment; compare uploaded historical error logs with current source.
- Review authorization and record scope, validation, price/stock race conditions, file upload handling, secrets, payment callback security, audit coverage, and migration safety.
- Review open PRs and branches left from previous work; keep future work on `main` only.
- **Acceptance:** an evidence-based gap register with file paths and test/CI evidence; no duplicate feature is planned.

### Phase 1 — Commerce foundations and product catalogue
- Define product identity: SKU, manufacturer/brand, model, category, product type, status, origin, and internal/external supply classification.
- Support electronic specifications: part number/MPN, package, electrical ratings, interfaces, compatibility, datasheets, manuals, certifications, images, and warranty terms.
- Support variants, units, bundles/kits, accessories, substitutes, and related products where needed.
- Support product lifecycle: draft, review, published, inactive, discontinued.
- Support controlled price lists, cost, selling price, currency, VAT/tax classification, and effective dates; restrict cost/margin visibility.
- Add catalogue management UI and public product discovery only after API permissions and content are ready.
- **Acceptance:** staff can create, review, publish, search, filter, and maintain real products with validated specifications and documents.

### Phase 2 — Suppliers, procurement, and inventory
- Supplier profiles, sourcing country, contacts, lead times, minimum order quantities, purchase currency, and supplier product references.
- Purchase requests and purchase orders with approvals, partial receiving, supplier invoices/documents, and discrepancy handling.
- Warehouses/stock locations, stock on hand, reserved, available, incoming, damaged, and reorder thresholds.
- Immutable stock movement ledger for receiving, sales, returns, transfers, adjustments, and manufacturing consumption/finished goods.
- Reservation and release rules; concurrency-safe stock allocation and order cancellation.
- Serial number, batch/lot, and warranty tracking for applicable devices/components.
- **Acceptance:** stock is explainable from movements; overselling is prevented; procurement and receiving reconcile to stock.

### Phase 3 — Customers, enquiries, B2B sales, and quotations
- Customer accounts, contacts, addresses, tax/business details, segments, and communication history.
- Product questions, engineering enquiries, RFQs, bulk orders, custom manufacturing, integration, and software/engineering service leads.
- Quotation builder with line items, alternatives, validity, delivery lead time, tax, shipping, payment terms, attachments, and approval workflow.
- Convert approved quotations to orders without re-entering data.
- Customer-specific pricing and negotiated terms with authorization.
- **Acceptance:** staff can track a lead from enquiry to approved quotation and sales order with full history.

### Phase 4 — Storefront, cart, checkout, and customer account
- Responsive, accessible storefront with category navigation, search, filters, comparison, product detail, datasheets, stock/lead-time messaging, and related products.
- Cart, saved items, guest checkout where policy allows, customer registration/login, addresses, and order history.
- Clear distinction between in-stock, backorder, made-to-order, RFQ-only, and discontinued products.
- Checkout recalculates price, discount, tax, shipping, and stock on the server; client totals are never trusted.
- B2B customers can request quotations or submit bulk/custom requirements instead of forcing normal checkout.
- **Acceptance:** a real customer can discover a product and submit a valid order or RFQ end-to-end.

### Phase 5 — Payments, invoicing, fulfilment, and delivery
- Payment methods selected after provider/business onboarding: bank transfer, cash on delivery where supported, and suitable Nepal payment gateways.
- International payment methods only after legal, banking, settlement, currency, and provider eligibility checks.
- Signed/verified provider callbacks, idempotent payment processing, reconciliation, payment status history, and failure handling.
- Invoice/credit note integration with the existing accounting model; no duplicate financial ledger.
- Shipping zones, delivery charges, dispatch, tracking references, partial fulfilment, and delivery confirmation.
- **Acceptance:** order, payment, invoice, stock, and fulfilment states remain consistent and auditable.

### Phase 6 — Returns, warranty, service, and customer support
- Return requests, eligibility, inspection, exchange, refund approval, and stock disposition.
- Warranty registration and claims linked to serial/batch/product/order.
- Repair/service requests, installation, maintenance, and technical support handoff.
- Customer notifications and internal task assignment.
- **Acceptance:** after-sales support can trace a case to the original product, order, warranty, and service history.

### Phase 7 — AI agents and business development
- Lead discovery agent: find relevant organizations/projects/opportunities using approved sources and filters.
- Qualification agent: score fit, geography, capability match, budget/timing signals, and confidence with evidence.
- Outreach assistant: draft tailored messages and follow-ups; human approval before sending.
- Product/supplier research agent: compare technical fit, availability, price, lead time, and source reliability.
- Sales assistant: classify enquiries, recommend products, prepare RFQ responses and quotation drafts.
- Support assistant: answer from approved catalogue, manuals, policies, and order state; escalate uncertain/technical safety issues.
- Operations assistant: summarize low stock, delayed orders, supplier risks, and service backlogs.
- Central coordinator, permission-scoped tools, human approval gates, durable task records, retries/idempotency, cost limits, and full audit.
- **Acceptance:** every agent action is attributable, permission-checked, evidence-backed, and approval-gated for external or financial commitments.

### Phase 8 — Reporting, international readiness, and launch hardening
- Sales, margin, product performance, stock ageing, procurement, supplier lead time, order fulfilment, returns, and customer reports.
- Localization readiness for currency, address formats, tax rules, time zones, and shipping destinations.
- Nepal VAT/accounting review and international export/customs/tax requirements with qualified advisors before enabling relevant flows.
- SEO metadata, structured product data, analytics with privacy controls, performance, accessibility, rate limits, monitoring, backup/restore, incident response, and security testing.
- Staff training, operational runbooks, UAT, staged release, and rollback plan.
- **Acceptance:** business owners approve workflows; security and recovery checks pass; production launch is explicitly authorized.

## 4. Cross-phase non-functional requirements

- Authentication and backend RBAC for every management action and customer-owned record.
- Strict separation of public catalogue fields from internal cost, supplier, margin, and operational data.
- Server-side validation and idempotency for order/payment/stock-changing endpoints.
- Database constraints and transactions for order totals, stock reservations, payments, and ledger movements.
- Audit records for sensitive changes and state transitions.
- Secure document upload/download, file type/size validation, malware scanning strategy, and private storage access.
- Secrets kept outside source control; payment secrets and webhook verification keys handled securely.
- Automated unit, integration, API, browser, and migration tests appropriate to each slice.
- Accessibility, responsive layouts, clear error handling, and no fake success states.
- Backup and restore procedures tested before production commerce data is accepted.

## 5. Explicitly out of scope unless separately approved

- Public multi-vendor marketplace or seller self-service onboarding.
- Third-party sellers publishing directly to the catalogue.
- Unrestricted AI access to database, email, payment systems, or external messaging.
- Automatic financial commitments, refunds, contract acceptance, or unapproved outbound campaigns.
- Replacing the existing modular monolith or introducing microservices without a proven technical requirement.
- Enabling international payments or tax/export flows before provider and legal readiness are verified.

## 6. Definition of Done

A phase is complete only when its real user workflow is implemented across UI and API, persisted correctly, protected by server-side permissions, audited where appropriate, covered by automated tests, documented, and verified in CI or a controlled environment. A Prisma model, API stub, mock screen, or roadmap checkbox alone is not completion.

## 7. Execution order

Start with Phase 0 audit. Record what already works and preserve it. Fix confirmed blockers first. Then deliver Phase 1 catalogue foundations and proceed in dependency order. Update this document with evidence as phases are completed. All commits go directly to `main`; production deployment and destructive database operations require explicit authorization.


## 8. Initial repository audit — 2026-11-28

The following findings were verified against the current `main` source. They are a starting audit, not a claim that every commerce workflow has been exhaustively tested.

### Existing foundations to reuse

- Prisma multi-file schema already defines a basic `Product`, `Warehouse`, `Stock`, and `StockMovement` in `apps/api/prisma/models/inventory.prisma`.
- `apps/api/prisma/models/commerce.prisma` already defines basic `Customer`, `Order`, `OrderItem`, and `OrderPayment` records.
- `apps/api/prisma/models/finance.prisma` already defines invoices, invoice items, payments, accounts, expenses, and ledger entries.
- The API registers working module foundations for customers, enquiries, accounting, files, notifications, RBAC, and audit in `apps/api/src/app.module.ts`.
- A customer API exists under `apps/api/src/customers`; public enquiries exist under `apps/api/src/enquiries`.
- The public website already has engineering/company pages under `apps/web/src/app/[lang]`; preserve these and extend them with a store rather than replacing the company site.

### Confirmed gaps

- The current Prisma product record is minimal (SKU, name, description, category, unit/cost prices, reorder level, active flag). It does not yet express manufacturer/brand, model/MPN, detailed electronics specifications, variants, datasheets, origin, warranty, publication state, or currency/tax policy.
- Inventory schema has a simple per-product/per-warehouse quantity and movement type, but no verified reservation/available/incoming ledger workflow, receiving/purchase-order workflow, batch/serial tracking, or concurrency-safe allocation service was found in the registered API modules.
- Commerce schema has order header/items/payment rows, but no verified registered Commerce API module or end-to-end order/cart/checkout/payment workflow was found in `apps/api/src/app.module.ts`.
- No dedicated Inventory or Commerce API module appears in the current `apps/api/src` module directory listing.
- No customer-facing catalogue, product detail, cart, checkout, or customer order-history route appears in the current workspace routes or public `[lang]` route listing.
- No supplier/procurement API module appears in the registered API modules.
- Existing customer, enquiry, accounting, and website foundations should be integrated; do not create duplicate customer or financial ledgers.

### Historical build-error audit

The uploaded `api-build-error.txt` is not evidence of a current failure. Current `apps/api/src/accounting/accounting.service.ts` already supplies default invoice/expense statuses and converts Prisma Decimal values to numbers before arithmetic. Current `apps/api/src/prisma/prisma.service.ts` contains no self-import or duplicate PrismaService declaration. The historical six TypeScript errors therefore appear addressed in the current source; confirm with the current CI build before changing these files.

The uploaded pnpm warning is also stale relative to current `main`: `package.json` no longer contains the deprecated `pnpm.onlyBuiltDependencies` key, and `pnpm-workspace.yaml` already contains the supported `onlyBuiltDependencies` setting. Do not repeat this fix.

### Current CI / deployment evidence

- Commit `58354755a3c619d97b25122211ccfb398c175c5b` (this plan) triggered workflow run [#46](https://github.com/bikash-ananda/BEOS/actions/runs/46102632870).
- The workflow's `validate` job concluded `failure`; `build` and `deploy` were skipped. The available GitHub job response did not expose step-level logs, so the failing validation step/root cause remains unconfirmed.
- The commit status also reported a Vercel context with description `Deployment was blocked`. This is separate from the GitHub Actions workflow and needs provider-side diagnostics if the public-site deployment is intended to remain active.
- No production deployment or database migration was initiated by this work.

### Branch / PR housekeeping

- Draft PRs #1 and #2 were closed because their proposed scope/branding did not reflect the confirmed direction and all future work is to go directly to `main`.
- Several pre-existing non-main branches were already present in the repository. No new branch was created for this work. Existing branches are left untouched pending an explicit cleanup decision; future work will target `main` only.

### Audit-driven next implementation slice

Before adding new schema, inspect the migration history and current RBAC permission definitions, then build the catalogue foundation around the existing Product model. Reuse the existing Customer and Accounting records. Do not build cart/payment integrations until product publication, stock semantics, order state transitions, and server-side permissions have been defined and tested.
