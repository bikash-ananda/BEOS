# BEOS — Bikash Engineering Operating System

BEOS is the employee operating platform for **Bikash Engineering Pvt. Ltd.** in
Pokhara, Nepal. Mitra remains the public engineering and technology brand.

BEOS is a pnpm modular-monolith workspace:

- `apps/api` — NestJS API on port 3001
- `apps/web` — Next.js application on port 3000
- `infra` — local PostgreSQL infrastructure
- `docs` — product decisions and implementation progress

## Mitra Electronics

Mitra Electronics is being developed as the public bilingual commerce and engineering-services domain within BEOS. Its approved objective, scope boundaries, phase gates and development rules are defined in [`docs/MITRA_ELECTRONICS_GUIDE.md`](docs/MITRA_ELECTRONICS_GUIDE.md). The phase-by-phase delivery status and implementation evidence are tracked in [`docs/MITRA_ELECTRONICS_ROADMAP.md`](docs/MITRA_ELECTRONICS_ROADMAP.md). Read the guide before extending this domain.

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
environment variables:

In Windows PowerShell, enter the credentials at prompts rather than saving
them in an environment file:

```powershell
pnpm --filter api rbac:seed
$env:BOOTSTRAP_ADMIN_EMAIL = "bikashengineering100@gmail.com"
$env:BOOTSTRAP_ADMIN_NAME = Read-Host "Administrator full name"
$password = Read-Host "Initial administrator password (at least 11 characters)" -AsSecureString
$env:BOOTSTRAP_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $password).Password
pnpm --filter api bootstrap:admin
Remove-Item Env:BOOTSTRAP_ADMIN_EMAIL, Env:BOOTSTRAP_ADMIN_NAME, Env:BOOTSTRAP_ADMIN_PASSWORD
Remove-Variable password
```

The bootstrap command refuses to overwrite an existing account. Do not place
the administrator password in a tracked environment file. The seeded account
has the Super Admin role and can sign in on `/login` with an emailed code or
the initial password. Production email-code sign-in requires the SMTP settings
described in [production deployment](docs/production-deployment.md). Change
the initial password at `/account` after the first sign-in.

After signing in, administrators can create branches and departments, define
custom roles, generate one-time invitation and password-reset links, update
employee assignments, approve or remove employee access, and create password
reset links from `/admin`. Account removal revokes sessions while preserving
business records and audit history. Employees can change their own password at
`/account`; new and reset passwords must be at least 12 characters.

Users who forget their password can use Forgot password on /login to receive a
one-time code at their registered email address, verify it, and set a new
password. Production SMTP settings are required. The code expires after five
minutes, and completing a reset revokes the account's active sessions and
sends a password-change notice. Administrator-issued reset links remain
available from /admin.


Employees with the corresponding permissions can use `/communication` for
company discussions, conversations, and announcements; `/work` for meetings,
decisions, and assigned tasks; and `/files` for authorized company documents.
These surfaces use persisted records and show truthful empty states rather than
demo data.

## Workspace operations

The protected workspace includes identity and administration, files,
notifications, communication, meetings, tasks, customers, and project delivery.
Projects provide a permission-scoped register, team and milestone tracking,
task links, and finance views for authorized roles. Project health and financial
figures come from persisted budgets, expenses, approvals, and revenue records.
Progress and verification evidence live in
[`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md).

VS Code users can run the repository build, API and web tests, OpenAPI type
generation, and Prisma validation from the tasks in `.vscode/tasks.json`.

VS Code also has project-scoped MCP servers in `.vscode/mcp.json`. They provide
workspace file tools, read-only GitHub tools, read-only PostgreSQL access, and
BEOS project/task lookups. The BEOS MCP server exposes read-only tools allowed
by the selected employee's permissions. On first use, VS Code prompts for a
BEOS account email and a PostgreSQL DSN; the account must have
`projects.read` or `tasks.read`. Project and task tools use the same visibility
rules as the API, including project finance restrictions. The MCP server works
without an AI provider key and can be used by compatible clients.
The PostgreSQL DSN must belong to a read-only database role; create one for the
local database before connecting:

```sql
CREATE ROLE beos_mcp_reader LOGIN PASSWORD 'replace-with-a-unique-password'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT CONNECT ON DATABASE beos TO beos_mcp_reader;
GRANT USAGE ON SCHEMA public TO beos_mcp_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO beos_mcp_reader;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT ON TABLES TO beos_mcp_reader;
```

Enter a DSN such as
`postgresql://beos_mcp_reader:<url-encoded-password>@127.0.0.1:5433/beos`.
Do not grant this role write privileges or use the application's database
credentials. Sign in to GitHub when VS Code prompts. MCP servers can be
managed from the Command Palette with **MCP: List Servers**.

Coordinated PostgreSQL and file recovery procedures live in
[`docs/BACKUP_RESTORE.md`](docs/BACKUP_RESTORE.md). Production configuration,
deployment, migration, bootstrap, and rollback procedures live in
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md); isolated migration testing is defined
in [`docs/MIGRATION_REHEARSAL.md`](docs/MIGRATION_REHEARSAL.md).

For the current cPanel Node.js setup and Mitra domain, use
[`docs/CPANEL_DEPLOYMENT.md`](docs/CPANEL_DEPLOYMENT.md).
