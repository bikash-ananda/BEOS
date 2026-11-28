# MITRA Product Definition

<!-- impeccable:product-schema 1 -->

## Platform

Internal company operating platform with a responsive web application and planned native Android/iOS clients.

## Organization

Bikash Engineering Pvt. Ltd.

## Product Purpose

MITRA is the single connected digital workspace for Bikash Engineering's own
business and engineering operations. It brings company identity, people,
projects, finance, inventory, procurement, engineering, field work, IoT, and
controlled AI assistance into one permission-aware platform.

MITRA is for one organization: Bikash Engineering. It is not currently being
developed as a multi-tenant SaaS platform, white-label product, or public
third-party marketplace. The company operates in Nepal and internationally;
MITRA must support those internal business operations without turning the
product scope into a public marketplace.

## Users and Access

- Employees use one authenticated workspace for company tools and records
  permitted by their role and organizational scope.
- Administrators provision employee access, invitations, roles, permissions,
  branches, departments, and account lifecycle.
- Managers and authorized employees carry out business and engineering
  workflows within their assigned responsibilities.
- Customer or supplier access may be introduced only for specific, approved
  workflows such as quotation review, order status, service requests, or
  procurement coordination. Such access is restricted to the relevant records
  and does not create a separate SaaS tenant.
- There is no public self-registration.

## Positioning

MITRA uses one shared identity, permission, and organization model as the
foundation for every business capability. New modules must reuse employee,
role, branch, department, audit, notification, and workflow services rather
than becoming disconnected applications with duplicated company data.

## Operating Decisions

- **Platform model:** Internal platform for Bikash Engineering only.
- **Market:** Support the company's own Nepal and international operations.
- **AI automation:** High automation for permitted routine work. Financial,
  security, personnel, external commitments, and destructive actions require
  policy controls and approval appropriate to their risk.
- **Mobile:** Responsive web/PWA and native Android/iOS applications. Reuse the
  same authenticated API and business rules; do not duplicate domain logic.
- **Architecture:** Continue the existing Next.js, NestJS, PostgreSQL, Prisma,
  and pnpm modular monolith. Do not introduce microservices without a
  demonstrated technical need.
- **Delivery:** Extend existing modules; do not rebuild working capabilities.

## Current Product Baseline

The existing repository contains implementation for:

- Employee identity, credential login, sessions, invitations, and account
  administration.
- Roles, permissions, branches, and departments.
- Authorized workspace files, notifications, and audit records.
- Company discussions, scoped conversations, announcements, and live updates.
- Meetings, participants, agendas, notes, minutes, decisions, and tasks.
- Customer records and public enquiry intake.
- Project registers, teams, milestones, task links, budgets, expenses, and
  project reporting.
- Knowledge ingestion/search and permission-scoped retrieval foundations.
- Accounting and people-related foundations that require further completion.

The presence of code or database models is not, by itself, proof that a feature
is production complete. Feature status must be based on implementation,
authorization, tests, and documented evidence in the implementation plan.

## Product Principles

1. **One company, one source of truth.** Shared company records must not be
   duplicated across independent tools.
2. **Real records, never demo fallbacks.** Empty and failure states must remain
   truthful instead of substituting fabricated activity or metrics.
3. **Access is explicit.** Backend authorization is authoritative. The UI must
   expose only capabilities the current user can access.
4. **Auditable operations.** Material business changes must record who did
   what, when, and to which record.
5. **Safe automation.** AI uses permission-controlled APIs and tools; it never
   bypasses role permissions, approval rules, or audit requirements.
6. **Ship verified slices.** Each iteration must be usable, maintainable, and
   production-oriented before the next dependent capability is released.
7. **Preserve working architecture.** Reuse current modules and contracts;
   replace only when evidence demonstrates a real limitation.
8. **International-ready company operations.** Design for relevant currencies,
   time zones, addresses, units, and jurisdiction-specific configuration.
   Regulatory compliance must be validated rather than assumed.

## Delivery Sequence

1. Audit and stabilize the existing repository and deployment.
2. Complete the core internal platform: organization, permissions, workflows,
   audit, notifications, documents, search, and dashboards.
3. Complete company business operations: CRM, sales, projects, inventory,
   procurement, finance, people, and service.
4. Deliver the central MITRA AI coordinator and permission-controlled agents.
5. Extend engineering, field, IoT, and device operations.
6. Deliver native mobile clients and offline field workflows using shared APIs.
7. Add advanced reporting, forecasting, and operational intelligence.

## Brand Commitments

- Product name: **MITRA**.
- Organization: **Bikash Engineering Pvt. Ltd.**
- User-facing product copy must use MITRA, not legacy repository identifiers.
- Do not invent company headcount, office count, customer proof, testimonials,
  pricing, benchmarks, or finalized logo assets.

## Accessibility and Localization

The web workspace must support keyboard navigation, readable contrast, visible
focus, and responsive desktop/tablet/mobile layouts. Loading, empty, error,
and denied states must be explicit and recoverable where possible.

English remains the initial implementation language unless a later localization
iteration is approved. The architecture should avoid hard-coded business logic
that would prevent Nepali/English localization.
