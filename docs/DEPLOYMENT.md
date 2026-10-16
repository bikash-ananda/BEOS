# BEOS Production Deployment

This runbook describes a single-instance Phase 1 deployment: one NestJS API,
one static Next.js export served by Caddy, PostgreSQL 16 or newer, and a durable local filesystem
mounted at `FILE_STORAGE_PATH`. Run PostgreSQL and file storage on persistent,
backed-up volumes. Horizontal API scaling requires shared file storage and a
distributed rate-limit and Socket.IO adapter before adding replicas.

## Release inputs

- A reviewed Git revision and the matching `pnpm-lock.yaml`.
- The public Mitra site origin: `https://mitrasolution.com.np`.
- Docker Engine with the Compose plugin on the VPS.
- TLS terminated by Caddy in the production Compose stack, or by a verified
  existing proxy configured for this site.
- A dedicated, writable upload directory; never use `/`, a home directory, or
  a shared application directory.
- A coordinated database and file backup as described in
  `docs/BACKUP_RESTORE.md`.

## Required configuration

Start from `deploy/.env.production.example`; keep production values in the
VPS-only `/opt/mitra-beos/.env.production` file, not in Git. Production requires:

- `NODE_ENV=production`
- `WEB_ORIGIN` containing only the exact HTTPS browser origin(s)
- a random `AUTH_ACCESS_SECRET` of at least 32 characters
- `AUTH_COOKIE_SECURE=true`
- `FILE_STORAGE_PATH` on the persistent file volume
- deliberate file size, per-user quota, and total workspace quota values
- `TRUST_PROXY_HOPS` equal to the exact number of trusted proxies before Nest
- `SITE_ADDRESS` set to the public HTTPS hostname used by Caddy
- `POSTGRES_PASSWORD` set to a random, URL-safe value

The web image serves a static Next.js export through Caddy. Caddy routes
`/api/*`, including Socket.IO upgrades, to the NestJS API. Do not publish the
repository folder as a static directory. Leave `NEXT_PUBLIC_API_ORIGIN` empty
for the same-origin Caddy route. Set `WEB_ORIGIN` and `SITE_ADDRESS` to the
verified HTTPS origin, for example `https://mitrasolution.com.np` and
`mitrasolution.com.np` respectively. The website's canonical URLs, sitemap,
and social metadata use the configured public origin.

The BEOS `/files` uploader stores private workspace documents behind BEOS
authentication and permissions; it is not a public Mitra media library. Until
a reviewed public content-management feature exists, publish approved website
images as optimized assets in `apps/web/public/` and reference them from the
site. Do not expose private workspace uploads by linking them from the public
website.

`API_RATE_LIMIT` and `API_RATE_TTL_MS` configure the in-process global limiter.
Authentication endpoints retain stricter source-defined limits. `LOG_LEVEL`
defaults to `info`; request cookies, authorization headers, API keys, password
fields, reset/invitation tokens, and response cookies are redacted.

## Reverse proxy contract

Expose only the HTTPS web origin publicly. Caddy routes `/api/*` and WebSocket
upgrades for `/api/v1/socket.io` directly to the API. Leave
`NEXT_PUBLIC_API_ORIGIN` empty for same-origin requests. If an existing proxy
already owns ports 80 or 443, do not stop or replace it; integrate a hostname
route to the BEOS web service and set `TRUST_PROXY_HOPS` to the exact number of
trusted proxies before Nest.

Forward the client address only through trusted infrastructure. A wrong
`TRUST_PROXY_HOPS` value lets clients spoof rate-limit identities or causes all
traffic to share one identity.

## Release checks

The GitHub workflow builds the locked images from the selected `main` commit.
Review database migrations before merging them. On first deployment or when a
migration is pending, enter a write-maintenance window and create the
coordinated database and file backup before manually dispatching the workflow
with `migrations_backed_up=true`. The API image runs Prisma `migrate deploy`
when it starts; production never uses `migrate dev` or `db push`.

After a release, confirm:

   - `/api/v1/health` returns success;
   - `/api/v1/ready` confirms PostgreSQL connectivity;
   - `/api/docs` reflects the released contract;
   - an administrator can sign in and refresh a session;
   - an authorized user can list and download an existing file;
   - Socket.IO connects through the deployed proxy path.

Then end maintenance and watch error rate, readiness, disk capacity, database
connections, and quota responses.

## Automatic deployment from GitHub main

`.github/workflows/deploy-production.yml` builds the API and web images on a
GitHub-hosted runner, publishes release-tagged images to GHCR, then connects to
the VPS over SSH and updates only the `mitra-beos` Compose project. It never
runs `docker compose down` or removes other Compose projects. Before enabling
the workflow, confirm Docker Compose is installed, create the dedicated
`/opt/mitra-beos` directory owned by the deployment user, and place the
production environment file at `/opt/mitra-beos/.env.production` with mode
`600`. Use [deploy/.env.production.example](../deploy/.env.production.example)
as the template. The workflow refuses to start if the runtime file is missing,
the application path points to a different repository, or ports 80/443 belong
to another host service or Docker project. Since this VPS also runs another
project, do not free those ports by stopping its services; integrate with the
existing proxy if either port is occupied.

Add these GitHub repository secrets:

- `BEOS_VPS_HOST` (the VPS IPv4 address)
- `BEOS_VPS_USER` (a dedicated user allowed to run Docker)
- `BEOS_VPS_SSH_PRIVATE_KEY` (the matching private key)
- `BEOS_VPS_KNOWN_HOSTS` (the verified SSH host key for that host and port)

Optionally set the repository variable `BEOS_VPS_SSH_PORT` if SSH does not use
port 22. Set `BEOS_DEPLOY_ENABLED` to `true` only after DNS, TLS, the existing
proxy/port layout, the deployment user, and the runtime file are ready. Every
subsequent push to `main` builds and deploys that commit when no new Prisma
migrations have accumulated since the last deployment. The first deployment,
or a release containing migrations, stops before changing services unless the
workflow is manually dispatched with `migrations_backed_up=true` after the
coordinated backup. Successful deployments record their commit in
`/opt/mitra-beos/deployed-sha`. The registry token is temporary and removed
from the server after the images are pulled.

## First deployment bootstrap

Run these from the repository root after the first successful deployment.
Create the first administrator exactly once:

```sh
docker compose --project-name mitra-beos \
  --env-file /opt/mitra-beos/.env.production \
  --file /opt/mitra-beos/app/docker-compose.prod.yml \
  exec --no-TTY api pnpm rbac:seed
```

Store bootstrap identity and password in a temporary environment file outside
the repository with mode `600`, export those values only in the current shell,
then run:

```sh
docker compose --project-name mitra-beos \
  --env-file /opt/mitra-beos/.env.production \
  --file /opt/mitra-beos/app/docker-compose.prod.yml \
  exec --no-TTY -e BOOTSTRAP_ADMIN_EMAIL -e BOOTSTRAP_ADMIN_NAME \
  -e BOOTSTRAP_ADMIN_PASSWORD api pnpm bootstrap:admin
```

The bootstrap command refuses to overwrite an existing account. Remove the
temporary password from shell history and the deployment environment after the
command completes.

## Rollback

Prisma production migrations are forward-only. Do not improvise a down
migration against live data.

- If the release fails before a migration, restart the previous application
  revision.
- If migrations ran and are backward compatible, keep the migrated database
  and run the previous revision only when its compatibility is documented.
- If a migration or new writes made the old revision incompatible, stop write
  traffic and restore the coordinated pre-release database dump and file
  archive into verified empty targets. Follow `docs/BACKUP_RESTORE.md`, then
  point the previous revision at the restored targets.
- Preserve the failed environment and logs for diagnosis. Never run `migrate
reset`, delete migration rows, or edit an applied migration in production.

Record the deployed revision, migration names, backup manifest, approver,
timestamps, health evidence, and rollback decision for every release.
