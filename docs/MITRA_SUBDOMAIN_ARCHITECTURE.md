# Mitra Electronics — Public, Shop, and Admin Domain Architecture

**Decision date:** 2026-12-16  
**Repository:** `bikash-ananda/BEOS`  
**Canonical branch:** `main`  
**Status:** Domain structure approved; shop/admin host routing and shop surface implemented on main, CI/browser verification and live DNS/production changes still pending.

## 1. Approved domain structure

Mitra will use one public company website, one public shopping subdomain, and one staff-only operations subdomain.

| Hostname | Audience | Responsibility |
|---|---|---|
| `https://mitrasolution.com.np` | Public | Company website, engineering services, projects, about, contact, support and entry links |
| `https://shop.mitrasolution.com.np` | Public customers | Electronics catalogue, product detail, quote requests, cart, checkout, customer orders and future customer account |
| `https://admin.mitrasolution.com.np` | Employees and authorized management | BEOS workspace, administration, products, orders, inventory, procurement, finance and internal operations |
| `https://www.mitrasolution.com.np` | Public alias | Permanent redirect to the apex public domain |

Inventory, accounting, orders, procurement and other internal functions remain modules inside the staff workspace. They do not receive separate subdomains at this stage. Do not create an `api.` hostname for the browser application in the initial deployment.

The public website must provide customer-facing company information and a clear **Shop Electronics** link only. It must not expose employee/staff login links, buttons, labels or portal navigation. Employees and authorized management access the workspace directly through `https://admin.mitrasolution.com.np`. The shop must link back to the public company website; the admin workspace may provide safe links back to the public website and shop.

## 2. Architecture decision: one platform, distinct web surfaces

Keep Mitra Electronics inside the existing BEOS modular monolith:

- One Git repository and canonical `main` branch.
- One Next.js codebase, with distinct corporate-site, storefront and staff-workspace layouts/entry routes.
- One NestJS API.
- One PostgreSQL database and Prisma schema.
- One canonical set of Product, Customer, Quotation, Order, Stock, File and Accounting records.
- One internal file store and existing audit/notification infrastructure, subject to each record's access scope.

Do not build three independent applications, three APIs, duplicate databases, duplicate product/customer ledgers or a microservice architecture merely to obtain separate hostnames.

The web surfaces are separated by audience and navigation, not by duplicating business logic. Corporate pages remain on the apex domain; store routes are presented under the shop hostname; employee workspace routes are presented under the admin hostname.

## 3. Findings from the current main branch

The audit was performed against main commit `ad2f49e3211f5b7417cfe3703743e67713e18283`.

### Existing capabilities to reuse

- The public corporate website already has English and Nepali route support under `/[lang]`.
- The public catalogue and storefront already exist under `/[lang]/store`, including product browsing, product detail, quote basket and related customer-facing pages.
- The employee workspace already has protected routes for dashboard, administration, products, orders, inventory, customers, enquiries, quotations, accounting, people, files and projects.
- The employee workspace uses a session boundary; the API has global access-token and permission guards.
- API calls use relative `/api/v1` paths. The production web Caddy proxy forwards `/api/*` to the internal API service.
- The production deployment has one web service published only on host loopback `127.0.0.1:8081`; API and PostgreSQL are not published as public host ports.
- The existing production topology has an outer host-level Caddy reverse proxy and an inner Caddy static-file/API proxy. Preserve both layers and their existing responsibility.
- The API `WEB_ORIGIN` setting already accepts a comma-separated list of exact origins.

### Gaps that must be addressed

1. The current public language layout renders the corporate website header/footer around the store routes too. The shop needs a dedicated customer-facing shell while preserving existing URLs and shared components.
2. The corporate navigation currently links to the store on the same hostname. It must link to the shop hostname. The public site must not expose an employee login or staff-portal entry; admin access is direct through the admin subdomain.
3. The store and corporate routes currently share the same static Next.js export. Route/layout and canonical-URL handling must be made intentional so the same content is not accidentally presented as duplicate corporate/store pages.
4. The employee login/session is already present, but a separate customer account/authentication workflow has not been established by this audit. Current checkout code supports guest checkout and upserts a customer record from checkout details; this is not equivalent to a customer identity and account portal.
5. Several order and inventory API operations currently rely on broad `products.read/write/manage` permissions. The staff portal needs resource-specific server-side permissions so, for example, access to product catalogue editing does not automatically imply order, stock adjustment, payment or procurement authority.
6. The inventory API contains supplier, warehouse, purchase-order receiving, stock-ledger, reservation, transfer and reorder-alert operations, but the employee Inventory UI and complete workflow must be audited and tested before claiming the operational phase complete.
7. The production environment currently lists only the apex site in `WEB_ORIGIN`. The exact shop and admin origins, WebSocket origin policy, and host-only cookie behaviour need integration tests before activation.
8. SEO metadata, canonical links, language alternates, public sitemaps/robots handling and admin no-index behaviour need to reflect the new host boundaries.

## 4. Request routing and authentication

### Browser/API traffic

Each hostname should use same-origin browser requests to `/api/v1/*`. The existing web Caddy layer continues forwarding those paths to `api:3001` inside the private Compose network. This avoids introducing a cross-origin API dependency for the public site, shop and staff portal.

Do not expose the API or PostgreSQL ports publicly. Do not introduce `api.mitrasolution.com.np` merely to support the three browser surfaces. A separately designed API hostname may be considered later for external/mobile integrations, with its own authentication and CORS review.

### Cookies and session separation

- Keep `AUTH_COOKIE_DOMAIN` unset. The current API then issues host-only cookies.
- Employee login on `admin.mitrasolution.com.np` must not create a broadly shared cookie for every subdomain.
- Customer authentication, when implemented, must be a separate customer identity/session boundary. A customer token must never be accepted as an employee workspace identity.
- Do not set the cookie domain to `.mitrasolution.com.np` as a shortcut to share sessions between shop and admin.
- Configure the exact allowed origins for the public site, shop and admin in `WEB_ORIGIN`; do not use a wildcard. Verify both HTTP CORS and Socket.IO/WebSocket behaviour.

### Host entry points

- Apex `/` retains the existing language-aware corporate home route.
- Shop `/` redirects to the existing language-aware store route (initially `/en/store`, subject to preserving the site's current language selection behaviour).
- Admin `/` redirects to employee `/login`; after authentication, the employee enters the protected workspace.
- The apex site's Shop link opens the shop hostname. The apex site has no employee login link or admin entry point.
- The shop's company/home links open the apex hostname.
- Existing public and staff deep links must continue to work after redirects.

These host redirects are navigation conveniences, not security controls. The API remains the authoritative permission boundary.

## 5. Security requirements for the admin hostname

An `admin.` DNS name is not private by itself. Unless an access gateway, VPN or network allowlist is added, the login page remains reachable from the public internet. The following controls are required:

- HTTPS and secure HTTP-only host-only cookies.
- Employee authentication and server-side permission checks on every protected API operation.
- Resource-specific permissions for catalogue, orders, stock, procurement, payments/accounting, HR and administration.
- Strong password policy, rate limiting, session expiry/revocation and secure password recovery.
- MFA for privileged roles; review whether all employees need an additional factor before production launch.
- Audit records for sensitive changes and approval actions.
- No-index metadata and appropriate response headers for admin pages; no private workspace content in public sitemap.
- Security tests for unauthenticated, wrong-role, cross-customer and cross-host requests.

An access gateway or VPN can be added after the DNS/provider and staff access requirements are verified. It must not be treated as a substitute for API authorization.

## 6. Reverse-proxy and deployment shape

Retain the current deployment shape:

```text
Internet / HTTPS
  |
  +-- mitrasolution.com.np
  +-- shop.mitrasolution.com.np
  +-- admin.mitrasolution.com.np
  +-- www.mitrasolution.com.np --> apex redirect
  |
Existing host-level Caddy (ports 80/443, automatic TLS)
  |
  +-- host-based redirects / routing
  |
127.0.0.1:8081
  |
Existing BEOS web container and inner Caddy
  |-- static Next.js export
  |-- /api/* and WebSocket upgrade --> api:3001
  |
Private Compose network
  |-- NestJS API
  |-- PostgreSQL
  |
Persistent PostgreSQL and upload volumes
```

All three hostnames may initially route to the same existing web service and its same-origin API proxy. The web application must render the correct audience-specific route/layout and navigation. Host routing must be additive to the existing host Caddy configuration; never replace the host Caddyfile or disturb other projects on the shared VPS.

The current production deployment runbook identifies `169.58.25.131` as the target VPS and `127.0.0.1:8081` as the BEOS web listener. Re-check current DNS, host Caddy, port ownership, certificates, deployment account and live containers immediately before any production change; these documented values are not proof of current live state.

## 7. DNS and TLS plan (not yet applied)

After the server and DNS state are verified, create explicit DNS records for:

- Apex `mitrasolution.com.np` (existing public host).
- `www` alias/record for the apex redirect (existing public host).
- `shop` pointing to the verified BEOS server.
- `admin` pointing to the verified BEOS server.

Do not create wildcard DNS unless a concrete future requirement justifies it. Add exact host blocks to the existing host Caddy configuration, validate the configuration, and only then reload Caddy. Verify automatic HTTPS issuance/renewal for each hostname and ensure ports 8081, 3001 and 5432 remain unavailable from the public internet.

No DNS, firewall, Caddy, TLS, production Compose, database or live application changes are authorized or performed by this architecture record.

- Product photos and manufacturer documents must follow [MITRA_STORAGE_LIGHT_CATALOGUE.md](MITRA_STORAGE_LIGHT_CATALOGUE.md): store approved external HTTPS URLs and source metadata, not image/document binaries on the VPS. Public stock must be computed from existing Stock and active reservations without exposing warehouse or supplier details.

## 8. Implementation sequence and acceptance gates

### Gate A — Finish current catalogue foundation

Follow the existing Mitra guide and roadmap. The current Phase 1 catalogue gate remains active; the domain decision does not skip it. Complete staff product lifecycle, bilingual content, safe public DTOs, document privacy, audit and end-to-end tests.

### Gate B — Separate the three web experiences

- Create a corporate-site shell, dedicated storefront shell and staff workspace shell within the existing Next.js application.
- Preserve existing public URLs where possible; use route groups/layout refactoring rather than duplicating page or API implementations.
- Move storefront links/navigation to the shop hostname. Keep employee login and workspace navigation exclusively on the admin hostname; do not add public-site staff-portal links.
- Route staff entry to admin; retain deep links and secure login redirects.
- Add canonical URLs, language alternates, separate public sitemaps and admin no-index controls.
- Verify static export compatibility, page refresh/deep links, local language selection and mobile navigation.

### Gate C — Strengthen identity and role boundaries

- Keep employee identity/session on admin host.
- Design and implement customer identity/session separately before claiming customer accounts are ready.
- Introduce narrow, resource-specific permissions for orders, inventory, procurement, payment approvals and other sensitive operations.
- Update seed roles, custom-role UI, guards, controllers, migration and tests together.
- Verify that a product editor cannot perform stock adjustment, a storekeeper cannot approve payments, and a customer cannot read employee or another customer's records.

### Gate D — Verify same-origin proxy and host routing

- Extend exact `WEB_ORIGIN` entries to the three HTTPS hostnames.
- Preserve relative `/api/v1` requests and Socket.IO upgrade forwarding.
- Keep `AUTH_COOKIE_DOMAIN` unset.
- Test login/logout/refresh, CSRF/origin behaviour, WebSocket, document downloads, upload permissions, rate limiting and error handling independently on each hostname.
- Test the apex-to-shop/admin redirects and all deep links.

### Gate E — Deployment preparation

- Update deployment documentation and automated configuration checks.
- Verify DNS ownership, server state, Caddy configuration, SSH/deploy secrets and runtime environment without exposing secret values.
- Keep the existing single web listener at `127.0.0.1:8081` unless a separately reviewed need proves otherwise.
- Run CI, static-export builds, integration/browser tests and production Compose validation.
- Only after explicit deployment authorization: make a coordinated backup if migrations require it, add DNS/Caddy host blocks, deploy the exact validated commit and verify each hostname.

### Gate F — Business launch readiness

Subdomain availability is not evidence that commerce is ready for real transactions. Before online sales, verify stock allocation, shipping charges, tax/VAT treatment, invoice rules, bank/COD operations, gateway merchant onboarding/callback verification, refunds, fulfilment, customer order access, privacy, support and UAT.

## 9. Explicit non-goals

- No separate API, database or microservices for each hostname.
- No public `api.` subdomain in the first release.
- No separate inventory subdomain; Inventory stays inside admin.
- No shared parent-domain employee cookie.
- No DNS or production proxy edits as part of ordinary code commits.
- No deployment on a normal push to `main`; keep the manual deployment gate.
- No claim of production readiness based solely on a passing CI run or working hostname.

## 10. Audit evidence at decision time

- Main commit: `ad2f49e3211f5b7417cfe3703743e67713e18283`.
- GitHub Actions run `49796271180` (run #210): the `validate` job passed dependency installation, Prisma validation/generation, API/web lint, API/web type checks, API/web unit tests, isolated migrations, API integration tests, production builds and production Compose validation. The `build` and `deploy` jobs were **skipped** because this was a push event; the workflow requires a manual `workflow_dispatch`, `BEOS_DEPLOY_ENABLED=true` and `deploy=true`. No production deployment occurred in this run.
- The repository had no open pull requests at the time of audit. Several older branches are substantially behind or diverged from main; do not merge their work blindly. Continue from main and cherry-pick nothing without a file/commit-level duplicate and relevance review.
- Existing roadmap still marks Phase 1 catalogue foundations as in progress. Later checkout/order and inventory code exists in main, but its presence alone does not satisfy later phase exit criteria.


## 11. Implementation checkpoint — 2026-12-16

The first code implementation is now present on `main`:

- Shop pages have a dedicated static route tree under `apps/web/src/app/shop/[lang]`, reusing the existing storefront components and shared API/cart state.
- The inner Caddy configuration routes `shop.mitrasolution.com.np` to those generated static routes without changing the browser-visible `/en/store` and `/ne/store` paths. Same-origin API requests are excluded from the rewrite.
- The corporate header links customers to the shop hostname only. Employee login and protected workspace routes are available directly on admin; apex staff paths redirect to admin without exposing a public login link.
- Admin host responses receive a no-index response header. Shop has its own robots and sitemap endpoints.
- The production environment example and runbook list exact HTTPS origins for apex, shop and admin. The runbook describes additive outer host-Caddy blocks and the www redirect.

This checkpoint is code/documentation only. CI and browser verification are pending. No live DNS, outer host Caddy, VPS runtime environment, TLS, firewall, production deployment or database change has been performed. Do not activate the new hostnames until the static-export artifacts, Caddy syntax, routing, cookies, API/WebSocket and mobile/browser tests pass. The `admin` hostname is not a private network boundary; authentication and server-side RBAC remain mandatory.
