# MITRA — Internal Operating Platform

**MITRA** is the internal digital operating platform of **Bikash Engineering Pvt. Ltd.** It connects the company's people, business records, engineering projects, field operations, and technology systems through one permission-aware workspace.

This repository is the existing pnpm modular-monolith codebase being extended to deliver MITRA. The GitHub repository name and historical package identifiers may retain legacy naming during a controlled migration; the product name shown to users and in current product documentation is MITRA.

## Workspace architecture

- `apps/api` — NestJS API on port 3001
- `apps/web` — Next.js application on port 3000
- `infra` — local PostgreSQL infrastructure
- `docs` — product decisions, engineering rules, and implementation progress

MITRA is currently an **internal platform for Bikash Engineering**, not a multi-tenant SaaS product or public marketplace. It must support the company's own work in Nepal and international markets. Customer and supplier access, where required, will be limited to explicitly authorized portal workflows.

## Requirements

- Node.js 22 or newer
- pnpm 10.34.5
- Docker Engine or Docker Desktop with Docker Compose

## Local setup

Install dependencies and create the API and web environment files:

```sh
pnpm install
cp .env.example .env
cp apps/web/.env.example apps/web/.env.local
```

Start PostgreSQL and apply existing migrations:

```sh
docker compose up -d
pnpm --filter api exec prisma migrate dev
```

Run the API and web application together:

```sh
pnpm dev
```

Local endpoints:

- Web application: http://localhost:3000
- API liveness: http://localhost:3001/api/v1/health
- API database readiness: http://localhost:3001/api/v1/ready
- API documentation: http://localhost:3001/api/docs

PostgreSQL is exposed only on `127.0.0.1:5433` for local development.

`WEB_ORIGIN` is the API's allowlist for credentialed browser requests.
`BACKEND_URL` is server-only Next.js configuration used to proxy `/api`
requests to the NestJS service, keeping authentication cookies same-origin in
the browser. `NEXT_PUBLIC_API_ORIGIN` selects the Socket.IO origin in local or
split-origin deployments. A same-origin production proxy can leave it empty,
but must forward WebSocket upgrades for `/api/v1/socket.io`. Change these
values to match the deployed web and API origins.

## First administrator

Seed the managed system roles and permissions at any time with:

```sh
pnpm --filter api rbac:seed
```

Create the first administrator once by supplying credentials through temporary
environment variables. In Windows PowerShell, enter credentials at prompts
rather than saving them in an environment file:

```powershell
pnpm --filter api rbac:seed
$env:BOOTSTRAP_ADMIN_EMAIL = "your-admin-email"
$env:BOOTSTRAP_ADMIN_NAME = Read-Host "Administrator full name"
$password = Read-Host "Initial administrator password (at least 11 characters)" -AsSecureString
$env:BOOTSTRAP_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $password).Password
pnpm --filter api bootstrap:admin
Remove-Item Env:BOOTSTRAP_ADMIN_EMAIL, Env:BOOTSTRAP_ADMIN_NAME, Env:BOOTSTRAP_ADMIN_PASSWORD
Remove-Variable password
```

The bootstrap command refuses to overwrite an existing account. Never put an
administrator password in a tracked environment file. Change the initial
password after the first sign-in.

Administrators can manage employee access, branches, departments, roles,
permissions, invitations, and password resets according to their permissions.
Account removal revokes sessions while preserving business records and audit
history.

## Existing workspace capabilities

The protected workspace includes identity and administration, files,
notifications, company communication, meetings, tasks, customers, and project
delivery. Projects provide a permission-scoped register, team and milestone
tracking, task links, and finance views for authorized roles. These capabilities
must continue to use persisted company records and server-enforced permissions.

The phased scope, dependencies, priorities, and acceptance criteria are tracked in
[the MITRA Master Development Backlog](docs/MITRA_MASTER_BACKLOG.md). The earlier
[implementation plan](docs/IMPLEMENTATION_PLAN.md) is retained as the historical
record of delivered iterations and their engineering notes.

## Development and recovery

VS Code users can run repository build, API and web tests, OpenAPI type
generation, and Prisma validation from the tasks in `.vscode/tasks.json`.

Project-scoped MCP tools provide workspace file operations, read-only database
access, and permission-scoped company project/task lookups. Any database reader
must use a dedicated read-only database role; never expose application database
credentials to an MCP client.

Coordinated PostgreSQL and file recovery procedures live in
[`docs/BACKUP_RESTORE.md`](docs/BACKUP_RESTORE.md). Production configuration,
deployment, migration, bootstrap, and rollback procedures live in
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md); isolated migration testing is
defined in [`docs/MIGRATION_REHEARSAL.md`](docs/MIGRATION_REHEARSAL.md).

## Product decisions

- Product name: **MITRA**.
- Organization: **Bikash Engineering Pvt. Ltd.**
- Platform model: internal company platform; no multi-tenant SaaS scope.
- Operating market: the company's own Nepal and international operations.
- AI: high automation for permitted routine work, with explicit controls for
  financial, security, personnel, and destructive actions.
- Clients: responsive web first, with native Android and iOS applications
  planned on the shared API.
- Architecture: preserve and extend the existing TypeScript modular monolith.
