# Mitra Electronics — Scope, Product Direction, and Development Guide

**Repository:** `bikash-ananda/BEOS`  
**Product:** Mitra Electronics, operated by Bikash Engineering Pvt. Ltd.  
**Parent platform:** BEOS — Bikash Engineering Operating System  
**Status:** Authoritative scope guardrail for Mitra Electronics development  
**Market:** Nepal-first  
**Languages:** Nepali and English  
**Operating model:** Company-owned, single-vendor store

> This guide keeps every implementation decision aligned with the approved Mitra Electronics objective. Read it before planning, coding, adding dependencies, changing architecture, or starting a new phase. The detailed delivery sequence and implementation evidence remain in [MITRA_ELECTRONICS_ROADMAP.md](MITRA_ELECTRONICS_ROADMAP.md).

## 1. The objective — what we are building

Build a reliable, bilingual electronics commerce and engineering-services platform for Mitra Electronics **inside the existing BEOS platform**.

The system must let customers in Nepal discover and enquire about electronics products, request quotations, purchase eligible products when checkout is introduced, and engage Bikash Engineering for custom hardware and engineering services. Company staff must be able to maintain accurate catalogue data, technical documents, stock, quotations, orders, procurement, engineering projects, manufacturing and after-sales work through the existing BEOS employee workspace.

The outcome is a real operating business system—not a demo storefront, a collection of disconnected pages, or an unrelated general-purpose ERP.

## 2. The six approved business lines

All customer-facing product and service work must support these approved lines:

1. **Electronics components and equipment** — passive components, semiconductors, ICs, microcontrollers, ESP32/Arduino/Raspberry Pi boards, sensors, motors, drivers, relays, power supplies, batteries, connectors, tools and test instruments.
2. **Modules and assembled electronics** — sensor/controller modules, IoT gateways, assembled PCBs, power-electronics modules and tested assemblies.
3. **Ready-made projects and kits** — robotics, IoT, smart agriculture, home automation, education, laboratory and research kits.
4. **Company-manufactured products** — verified products designed, assembled or manufactured by Bikash Engineering.
5. **Custom engineering: idea to real hardware** — requirements, circuit design, PCB design, firmware, prototyping, testing and delivery.
6. **Engineering services** — PCB design/assembly, embedded development, prototyping, education/research support and industrial automation solutions.

Do not invent products, stock, technical ratings, manufacturer authorization, manufacturing origin, certifications, prices, delivery promises, customer testimonials or business capabilities. Unknown information must remain explicitly unknown or require staff review.

## 3. Approved product and customer model

- Start as a **single-vendor company store**. Bikash Engineering controls catalogue, prices, publication and fulfilment.
- Supplier accounts are internal procurement records. They are not marketplace sellers.
- Serve hobbyists, students, colleges, robotics clubs, researchers, businesses and industrial customers.
- Start in Nepal, with NPR as the default currency. International selling, export, customs and multi-country tax workflows require a separate decision.
- Support Nepali and English customer-facing content. Preserve SKUs, MPNs, units, electrical symbols and manufacturer model strings exactly; never translate technical identifiers or ratings.
- Support both direct product sales and enquiry/quotation-only services or made-to-order products. Do not pretend every service is an immediately purchasable stock item.

## 4. Platform and architecture boundaries

- Mitra Electronics is a **business domain within BEOS**, not a separate application or independent backend.
- Reuse the existing Next.js web application, NestJS API, PostgreSQL database, Prisma schema/migrations, authentication, RBAC, audit, file storage, customer, enquiry, quotation, project, notification and accounting capabilities after verifying their actual behavior.
- Keep the existing modular-monolith architecture unless the owner explicitly approves a documented reason to change it.
- Do not create a second Product, Customer, employee identity, accounting ledger, file store, or database when an existing domain can be extended safely.
- Keep customer-facing authorization separate from employee workspace permissions. Public/customer users must never inherit employee workspace access.
- Follow the existing production topology and deployment documentation. Do not replace or bind the host-level Caddy reverse proxy, expose internal API/database ports, or alter unrelated services.
- Use the approved hostname boundaries in [MITRA_SUBDOMAIN_ARCHITECTURE.md](MITRA_SUBDOMAIN_ARCHITECTURE.md): the apex domain is the public company website, `shop.` is the public customer storefront, and `admin.` is the employee operations portal. Keep one BEOS API/database and preserve host-only sessions; do not create an API or inventory subdomain for the initial release.
- Prefer additive, reversible schema changes. Never reset, truncate, or destructively rewrite production data.

## 5. Delivery order — do not skip ahead

The roadmap is the execution sequence. Work in the following order, completing each phase gate before moving on:

| Phase | Required outcome |
|---|---|
| 0. Audit and safe baseline | Understand existing BEOS domains, reuse what works, identify gaps and verify CI/migration safety. |
| 1. Catalogue foundations | Bilingual product data, category-aware specifications, accurate source/lifecycle state, staff management, safe public catalogue and controlled product documents. |
| 2. Inventory and procurement | Suppliers, warehouses, stock ledger, receiving, transfers, reservations, reorder controls and traceability. |
| 3. Customer, RFQ and quotations | Customer enquiries, technical/custom RFQs, quotation versions, review/approval and conversion readiness. |
| 4. Storefront and checkout | Customer accounts, cart, server-calculated totals, stock-aware checkout and order lifecycle. |
| 5. Nepal payments and delivery | Verified payment integrations, reconciliation, invoices, shipping and fulfilment. |
| 6. Idea-to-hardware workspace | Customer requirements, engineering review, quotation, approved milestones and customer-safe deliverables. |
| 7. Manufacturing and PCB operations | Versioned BOM, work orders, material consumption, assembly, QC and finished-goods traceability. |
| 8. Warranty and support | Returns, repairs, warranty claims and after-sales service. |
| 9. AI assistance | Source-grounded product/datasheet assistance and internal workflow support with human approval. |
| 10. Launch readiness | Security, privacy, accessibility, performance, accounting/tax review, restore rehearsal, UAT and explicit launch approval. |

A phase may be split into smaller deliverable slices, but its dependencies and exit criteria must not be bypassed. Do not start a later phase merely because its UI looks useful.

## 6. Current priority and scope freeze

The active work is **Phase 1 — Catalogue foundations**. Finish and verify this phase before beginning inventory, checkout, payment, manufacturing or AI features.

Phase 1 is not complete until all of the following are true:

- Staff can create, edit, review, publish, unpublish and deactivate products using server-enforced permissions.
- Nepali/English content has deterministic fallback behavior.
- Category-aware technical specifications are validated without claiming that shape validation is engineering certification.
- Public catalogue responses expose only active, published, customer-safe fields; no cost price, supplier terms, internal stock locations, private notes or internal source metadata.
- Product datasheets, manuals, pinouts, wiring diagrams, firmware, libraries and sample files have explicit public/private controls. Public download is possible only for explicitly public documents attached to active, published products. Workspace-only files remain private.
- Changes that require audit are recorded.
- UI/API tests cover authorization, publication state, privacy boundaries, failure states and document access.
- Required CI checks, production builds and isolated migration tests pass.
- The roadmap records the exact commit, migrations, tests and remaining limitations.

Do not label Phase 1 complete based only on a schema, API stub, mock UI, successful local compile, or an unfinished CI run.

## 7. Explicit non-goals — do not build these without approval

The following are outside the current approved scope:

- A multi-vendor marketplace, seller onboarding, seller dashboards or seller commissions.
- A separate Mitra application/backend/database or premature microservices.
- A replacement for all BEOS company operations, HR, accounting or general ERP capabilities.
- Unrelated projects, domains, websites, devices or business modules.
- A foundation AI model trained from zero, unbounded autonomous agents, or AI actions before the underlying product and operational data are reliable. Bounded, permission-scoped Mitra AI Agents for product discovery, engineering assistance, BOM preparation, sales support, quotation drafting, and customer support are approved product capabilities; introduce them in stages, grounded in verified catalogue/stock/quotation/order data, with human approval for commitments and external or financial actions.
- Payment gateways, live checkout, refunds, courier integrations or financial automation before the required phases and verification.
- International commerce, multi-country tax/export workflows or unsupported currencies.
- A native mobile application before the web/API business workflow is stable and separately prioritized.
- Fake/demo catalogue entries, invented inventory, placeholder metrics presented as real, or fabricated engineering claims.
- Broad refactoring, dependency additions, infrastructure replacement or visual redesign unrelated to an approved phase.

If a proposed feature does not directly advance one of the six business lines or a required operational capability in the roadmap, defer it.

## 8. Engineering and safety rules

1. **Inspect before extending.** Search the existing schema, API, UI, permissions, migrations and tests before creating a new entity, route or component.
2. **One source of truth.** Reuse canonical product/customer/order/accounting records. Do not duplicate business facts across modules.
3. **Server is authoritative.** Never rely on hidden buttons or client-side checks for permissions, price, tax, discounts, stock, payment state or document privacy.
4. **Technical truth matters.** Ratings, pinouts, compatibility, safety limits and substitutions require manufacturer datasheets or approved engineering records. AI suggestions are not engineering approval.
5. **Protect private data.** Public APIs and downloads must use explicit allowlists and publication checks. Never leak storage keys, internal paths, cost, supplier or staff-only content.
6. **Audit important actions.** Product publication, document visibility, price-sensitive changes, approvals and operational state transitions need appropriate audit evidence.
7. **Test real workflows.** Include success, empty, invalid, denied, unavailable, retry and concurrency cases where relevant.
8. **Keep changes focused.** Avoid unrelated cleanup and unnecessary dependencies. Explain any unavoidable cross-domain change.
9. **Preserve data.** Use additive migrations and test against both empty and representative populated databases in isolated environments.
10. **No silent production actions.** Do not deploy, run production migrations, change DNS/proxy, expose services, send customer messages, or perform destructive operations without explicit owner authorization.

## 9. Repository and collaboration rules

- The canonical repository is `bikash-ananda/BEOS`; the working branch is `main`.
- Work directly on `main` as requested. Do not create branches or pull requests unless the owner changes this instruction.
- Before editing, confirm the latest `main` commit and whether a CI run is active. Avoid stacking commits while required validation is still running unless a critical correction is necessary.
- Keep the implementation roadmap current. Record commit hashes, migration names, tests, outcomes, known failures and next tasks.
- Never report a task as complete without checking the resulting repository state and relevant CI/test evidence.
- Production deployment is a separate owner-approved action. A passing CI run does not itself authorize deployment.

## 10. Scope-change decision gate

When a new idea or requested feature appears:

1. Identify which approved business line and roadmap phase it supports.
2. Check whether BEOS already has the required data model or workflow.
3. Identify dependencies, security/privacy impact, migration impact and operational cost.
4. If it is in scope and does not disrupt phase order, add it to the current phase backlog.
5. If it changes the business model, architecture, phase order, cost, production infrastructure or non-goals, **pause and ask the owner for explicit approval before implementation**.
6. Record approved changes in the roadmap and, when they change a durable product decision, update this guide.

Do not interpret silence, convenience, or technical possibility as approval to expand scope.

## 11. Source-of-truth and conflict handling

For Mitra Electronics work, use this order:

1. The owner's latest explicit decision in the current project.
2. This guide for the approved Mitra Electronics objective and boundaries.
3. [MITRA_ELECTRONICS_ROADMAP.md](MITRA_ELECTRONICS_ROADMAP.md) for phase sequence, implementation tasks and evidence.
4. Existing BEOS architecture/product documentation for shared platform behavior, subject to the Mitra-specific scope above.

The repository's general BEOS `PRODUCT.md` describes the parent employee platform. It must not be used to silently cancel the approved public Mitra Electronics customer/store scope. Conversely, Mitra Electronics must not rewrite unrelated BEOS modules or weaken shared BEOS security boundaries.

## 12. Definition of done

A deliverable is done only when it advances the approved objective, works end-to-end for its intended user, persists real data, enforces server-side authorization, protects private information, has appropriate audit coverage, passes relevant automated tests and builds, and is documented with evidence. If any of these are unknown, report the work as partial or unverified—not complete.

**Default instruction:** Stay within the approved Mitra Electronics objective, finish the current phase properly, and ask before expanding scope.


## 13. Owner-approved Agentic AI direction — 2026-12-23

Mitra Solution is to become an **AI Agents-powered Electronics R&D Procurement Marketplace** for Nepal, while remaining a company-owned, single-vendor store inside BEOS. Customers should be able to describe a research, robotics, AI, IoT, electronics or automation project and receive source-grounded product discovery, compatibility guidance, a draft Bill of Materials (BOM), stock-aware alternatives, and quotation/order assistance.

Approved bounded agent roles include Sales, Engineering/Product Discovery, BOM, Inventory Read, Pricing/Quotation Drafting, Procurement Research, Order Support, Customer Support, and SEO/Knowledge assistance. These are logical roles coordinated by one permission-aware orchestrator; do not create a separate backend, duplicate business records, or grant agents unrestricted database access.

Agent rollout is data-gated:
1. Read-only answers from approved product records and manufacturer documents.
2. Stock-aware recommendations and BOM drafts using authoritative inventory data.
3. Quotation and RFQ drafts using current approved prices and policies; staff approval before sending or committing.
4. Order-support actions using existing commerce APIs and customer authorization.
5. Later operational automation only with explicit permissions, idempotency, audit trails, spend/rate limits, and approval gates.

AI must not invent stock, price, technical ratings, compatibility, supplier lead times, shipping promises, certifications, or payment status. Technical safety/compatibility decisions require manufacturer evidence and/or qualified engineering review. No autonomous discounts, supplier purchases, refunds, payment confirmation, contract acceptance, or customer-facing commitments without the applicable human authorization.
