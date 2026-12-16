# BEOS production deployment — mitrasolution.com.np

This runbook deploys the existing static-export Next.js frontend, NestJS API,
and PostgreSQL database to Ubuntu 24.04. It does not deploy anything or modify
the live VPS.

## Production topology

```text
Internet :443
  -> existing host Caddy (automatic HTTPS)
  -> 127.0.0.1:8081
  -> web container Caddy :80
      /api/* -> api:3001
      other paths -> static Next.js export
  -> PostgreSQL on the private Compose network
```

The web frontend uses relative `/api/v1/...` requests and the WebSocket path
`/api/v1/socket.io`; `NEXT_PUBLIC_API_ORIGIN` is deliberately empty in the
production web build. The web container proxies those requests to the API by
its Compose service name. Host Caddy is the only public TLS endpoint. Compose
publishes only `127.0.0.1:8081`; neither the API nor PostgreSQL has a host port.
The API serves the existing `/api/v1/health` and `/api/v1/ready` endpoints.

The static Caddy file serves generated files and falls back through the export's
HTML/index paths on refresh. Both Caddy reverse-proxy layers support the
Socket.IO upgrade. API cookies are HTTP-only, `SameSite=Lax`, and secure in
production; leave `AUTH_COOKIE_DOMAIN` unset so cookies remain host-only.
Production PostgreSQL and Dockerfile base images are pinned by registry digest;
update those digests deliberately when applying upstream security updates.

## Prerequisites and GitHub configuration

- Point the DNS `A` records for `mitrasolution.com.np`, `www.mitrasolution.com.np`,
  `shop.mitrasolution.com.np`, and `admin.mitrasolution.com.np` to the verified
  BEOS VPS address (historically `169.58.25.131`; re-check before changing DNS).
  If publishing `AAAA` records, they must point to a working IPv6 listener;
  otherwise remove stale records. Do not create a wildcard record.
- Allow inbound SSH only from approved administration/runner sources where
  practical, and allow public TCP 80 and 443 for Caddy's HTTP validation,
  HTTPS, and certificate renewal. Do not expose 8081, 3001, or 5432 publicly.
- Install Docker Engine with the Compose plugin on the VPS. Keep the existing
  host Caddy service and site configurations intact.
- Enable GitHub Actions and ensure this repository can publish the two
  `ghcr.io/bikash-ananda/beos-api` and `beos-web` packages. The workflow's
  `GITHUB_TOKEN` receives only `packages: write` for publishing and
  `packages: read` for deployment. If packages are private, grant the
  repository's Actions token access to read them.

Configure these GitHub repository secrets:

- `VPS_HOST`: `169.58.25.131` or its verified SSH hostname.
- `VPS_USER`: dedicated deployment account.
- `VPS_SSH_KEY_B64`: base64-encoded private key for that account.
- `BEOS_VPS_KNOWN_HOSTS`: independently verified SSH host key line for the
  server and port. For port 22, use the normal hostname/IP entry; for a
  non-default port, use the `[host]:port` form. Do not trust unverified
  `ssh-keyscan` output.

Configure these repository variables:

- `BEOS_DEPLOY_ENABLED=true` only after server, secrets, DNS, and Caddy setup
  have been reviewed. This gates all production deployments.
- `BEOS_VPS_SSH_PORT=22` only if the port differs from 22.

The workflow runs checks on pushes to `main` and manual dispatches. A push to
`main` publishes and deploys its exact 40-character commit SHA only when
`BEOS_DEPLOY_ENABLED` is `true`. A manual dispatch requires the operator to
select `deploy=true`; it must be run against `main`. Releases that add or
cannot verify migration history stop before changing services until an
operator has made the required coordinated backup and manually confirms
`migrations_backed_up=true`. That checkbox is an operator attestation, not an
automatic backup.

## Server directory and runtime environment

Use a dedicated deployment account. Membership in the `docker` group grants
root-equivalent access; restrict that account, its SSH key, and the
`BEOS_VPS_SSH_PRIVATE_KEY` secret accordingly. From an administrator shell,
create the application directory (replace `beos-deploy` if using a different
account):

```sh
sudo install -d -o beos-deploy -g beos-deploy -m 0750 /opt/mitra-beos
sudo usermod -aG docker beos-deploy
```

Have the deployment account log out and back in after the group change, then
create the runtime-only environment file:

```sh
sudo sh -c 'test ! -e /opt/mitra-beos/.env.production &&
  install -o beos-deploy -g beos-deploy -m 0600 /dev/null \
    /opt/mitra-beos/.env.production'
sudoedit /opt/mitra-beos/.env.production
```

Use [`../deploy/.env.production.example`](../deploy/.env.production.example)
as the variable-name reference, but generate unique values on the server, not
in the repository. Run `openssl rand -hex 32` separately for
`POSTGRES_PASSWORD` and `AUTH_ACCESS_SECRET`; the deployment workflow verifies
both are 64-character hexadecimal values. Never reuse either value. Set:

```dotenv
POSTGRES_PASSWORD=<unique 64-character hex secret>
BEOS_IMAGE_TAG=<40-character production commit SHA>
WEB_ORIGIN=https://mitrasolution.com.np,https://shop.mitrasolution.com.np,https://admin.mitrasolution.com.np
AUTH_ACCESS_SECRET=<different unique 64-character hex secret>
AUTH_COOKIE_SECURE=true
TRUST_PROXY_HOPS=2
SMTP_HOST=<your SMTP server>
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<SMTP username>
SMTP_PASSWORD=<SMTP password>
SMTP_FROM=no-reply@your-domain.example
```

Also set `API_RATE_LIMIT`, `API_RATE_TTL_MS`, `LOG_LEVEL`,
`FILE_MAX_SIZE_BYTES`, `FILE_USER_QUOTA_BYTES`, and
`FILE_TOTAL_QUOTA_BYTES` to reviewed values. The file-size/user/total quotas
must satisfy the API's validation constraints. Set `BEOS_IMAGE_TAG` to the
40-character SHA selected for the first release; later deploys override it
with the exact workflow commit. `DATABASE_URL` is constructed
inside Compose using the password and the private `postgres` service address;
there is no separately exposed database URL to set. `SITE_ADDRESS` is not
used by this deployment. Do not put secrets in `NEXT_PUBLIC_*` values or
commit `.env.production`.

SMTP settings are required for production email-code sign-in, account
verification, and self-service password recovery. Use the SMTP credentials
supplied by your mail provider; keep the password only in the VPS runtime
environment file, and replace the example sender with an address authorized by
that provider. The API stores only hashed, short-lived verification codes and
never returns them in production. Password-recovery requests use a generic
response, code verification is limited to three attempts, and reset codes
expire after five minutes. Successful password resets revoke existing sessions
and send a password-change notice.

The two trusted hops are host Caddy and the internal web Caddy; therefore
`TRUST_PROXY_HOPS=2` matches this topology and the API's supported maximum.
The internal Caddy trusts forwarded headers only from private network ranges
so the host proxy's client address is preserved across the second proxy hop.
The API has no published port, so only the web proxy can reach it.
Do not set `AUTH_COOKIE_DOMAIN` unless a reviewed cross-subdomain cookie
requirement is introduced.

The workflow creates `/opt/mitra-beos/app` as the repository checkout and
symlinks its `.env.production` to the separately protected runtime file. It
refuses an unexpected repository path, a non-symlink app environment file, a
missing environment file, or a file not restricted to mode `600`. It does not
replace the server environment file with repository defaults.

## Host-level Caddy

Append these site blocks to the existing `/etc/caddy/Caddyfile` only after the
application's host-aware entry routes and static-export/browser tests pass. Do
not replace the file or alter existing site blocks. All three application hosts
reuse the same web listener and private API proxy; no `api.` hostname is used:

```caddyfile
mitrasolution.com.np {
    encode zstd gzip
    reverse_proxy 127.0.0.1:8081
}

shop.mitrasolution.com.np {
    encode zstd gzip
    @shopRoot path /
    redir @shopRoot /en/store 302
    reverse_proxy 127.0.0.1:8081
}

admin.mitrasolution.com.np {
    encode zstd gzip
    @adminRoot path /
    redir @adminRoot /login 302
    reverse_proxy 127.0.0.1:8081
}

www.mitrasolution.com.np {
    redir https://mitrasolution.com.np{uri} permanent
}
```

The `/en/store` and `/login` redirects are entry-point conveniences only. They
do not implement the dedicated shop shell, host-specific canonical URLs, or
admin authorization; those must be implemented and tested in the web app and
API before launch. Preserve all existing site blocks and merge routes into an
existing hostname block rather than creating duplicate Caddy site blocks.

Safely make the change as an administrator:

```sh
sudo grep -nE 'mitrasolution\.com\.np' /etc/caddy/Caddyfile
sudo cp -a /etc/caddy/Caddyfile \
  "/etc/caddy/Caddyfile.backup.$(date -u +%Y%m%dT%H%M%SZ)"
sudoedit /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
sudo systemctl status caddy --no-pager
sudo journalctl -u caddy -n 100 --no-pager
```

If either hostname already has a site block, add its route/redirect to that
existing block instead of creating a duplicate. Otherwise use `sudoedit` to
append only the two blocks above, preserving all existing configuration. If
validation fails, do not reload; restore the backup after reviewing the
validation error. Caddy on the host obtains and renews the public certificates;
the web container serves HTTP only and has no certificate volumes.

## First release and subsequent releases

1. Review changes, particularly every new Prisma migration. Check for data
   loss, long locks, destructive SQL, and compatibility with both the prior
   and new application versions. Never run `migrate reset`, `db push`, or
   restore over live data as a deployment step.
2. Create `/opt/mitra-beos/.env.production`, set its owner and mode as above,
   verify the DNS/firewall and safely append/reload the host Caddy blocks.
3. Set GitHub secrets and variables, and enable Actions package access. Set
   `BEOS_DEPLOY_ENABLED=true` only when ready to deploy.
4. Push a reviewed commit to `main`, or manually dispatch the workflow from
   `main` and select `deploy=true`. The workflow runs frozen-lockfile install,
   Prisma validation/generation, lint, type checks, API/web unit tests, API
   integration tests against a disposable CI PostgreSQL service, production
   builds, and Compose validation before publishing images.
5. On a first deployment, confirm that the target database is new/empty or
   make the required backup of existing data before selecting
   `migrations_backed_up=true`. The API image runs `prisma migrate deploy` at
   startup; a migration failure stops API readiness and leaves the release
   marked unsuccessful.
6. For each successful release the workflow pulls both SHA-tagged images,
   verifies readiness and the local web/API routes, then records the deployed
   SHA in `/opt/mitra-beos/deployed-sha`. It does not use `latest`, replace
   host Caddy, bind ports 80/443, or stop unrelated services.
7. When the first administrator is needed, use the existing one-time
   `pnpm bootstrap:admin` command in the API container with administrator
   credentials supplied through a protected temporary environment. The
   bootstrap command refuses to overwrite an existing account; do not put
   bootstrap credentials in the repository or workflow logs.

Before starting, the workflow checks that port 8081 is free or is already
owned by the `mitra-beos` web service. It intentionally does not treat the
host Caddy listeners on 80/443 as a conflict.

## Verification and operational smoke tests

On the VPS, check service status and health:

```sh
cd /opt/mitra-beos/app
export BEOS_IMAGE_TAG="$(cat /opt/mitra-beos/deployed-sha)"
docker compose --project-name mitra-beos \
  --env-file /opt/mitra-beos/.env.production \
  --file docker-compose.prod.yml ps
curl --fail --show-error http://127.0.0.1:8081/
curl --fail --show-error http://127.0.0.1:8081/api/v1/health
curl --fail --show-error http://127.0.0.1:8081/api/v1/ready
```

Verify host proxy, TLS, canonical redirect, and API routing from a client:

```sh
curl --fail --show-error --head https://mitrasolution.com.np/
curl --fail --show-error https://mitrasolution.com.np/api/v1/health
curl --fail --show-error https://mitrasolution.com.np/api/v1/ready
curl --head --show-error https://www.mitrasolution.com.np/
curl --head --show-error https://shop.mitrasolution.com.np/
curl --head --show-error https://admin.mitrasolution.com.np/
```

After first deploy, test login, token refresh and logout, a browser page refresh
on a nested route, static asset delivery, Socket.IO connectivity, and an
authorized file upload/list/download. Verify PostgreSQL and upload data remain
available after a planned web/API container recreation. Inspect Caddy status
and application logs without copying secrets into tickets or CI logs. These
commands are checks for the operator to run; the repository changes do not
prove DNS, external HTTPS, authentication, or production data behavior.

## Database backups, restoration, and rollback

Before every release that may migrate the schema, pause writes and make a
coordinated PostgreSQL plus uploaded-file backup. A database-only dump is not
enough because file metadata refers to bytes in the persistent upload volume.
See [`BACKUP_RESTORE.md`](./BACKUP_RESTORE.md) for integrity verification and
isolated restore instructions. A typical database dump, after stopping API
write traffic, is:

```sh
cd /opt/mitra-beos/app
export BEOS_IMAGE_TAG="$(cat /opt/mitra-beos/deployed-sha)"
docker compose --project-name mitra-beos \
  --env-file /opt/mitra-beos/.env.production \
  --file docker-compose.prod.yml \
  exec --no-TTY postgres \
  pg_dump --username=beos --dbname=beos --format=custom \
  --no-owner --no-privileges > /secure-backup/beos-database.dump
```

Verify the dump with `pg_restore --list` and a SHA-256 checksum. Back up the
`mitra-beos_beos_uploads` named volume in the same write pause, store both
artifacts encrypted and off-host, and verify checksums before approving a
migration. Keep the database and uploads volumes intact across deployments.
Never use `docker compose down -v`, remove volumes, or automatically restore a
backup.

For the upload volume, first verify the name with
`docker volume ls --filter name=mitra-beos_beos_uploads`, then archive it into
protected backup storage:

```sh
backup_dir=/secure-backup
docker run --rm \
  -v mitra-beos_beos_uploads:/source:ro \
  -v "$backup_dir:/backup" \
  alpine:3.22 sh -c 'tar -C /source -czf /backup/beos-files.tar.gz .'
docker run --rm \
  -v "$backup_dir:/backup:ro" \
  postgres:16@sha256:a902560563d3a5661228585f53474c5065e7f273b21ffd77e555a8b5682c5690 \
  pg_restore --list /backup/beos-database.dump
sha256sum "$backup_dir/beos-database.dump" "$backup_dir/beos-files.tar.gz"
```

Keep the backup directory access-restricted and encrypted at rest. Restore
only into verified empty database and upload targets using the procedure in
[`BACKUP_RESTORE.md`](./BACKUP_RESTORE.md); validate the dump with `pg_restore
--list` and its checksums before any restore attempt.

Prisma migrations are forward-only. For a failure before a migration, a
previous SHA-tagged application image may be redeployed without changing the
database. After confirming the previous SHA and that no migration was applied,
an operator can redeploy its images without touching persistent volumes:

```sh
cd /opt/mitra-beos/app
read -r -p "Previous 40-character commit SHA: " BEOS_IMAGE_TAG
[[ "$BEOS_IMAGE_TAG" =~ ^[0-9a-f]{40}$ ]] || {
  echo "Invalid commit SHA" >&2
  exit 1
}
export BEOS_IMAGE_TAG
docker compose --project-name mitra-beos \
  --env-file /opt/mitra-beos/.env.production \
  --file docker-compose.prod.yml config --quiet
docker compose --project-name mitra-beos \
  --env-file /opt/mitra-beos/.env.production \
  --file docker-compose.prod.yml pull
docker compose --project-name mitra-beos \
  --env-file /opt/mitra-beos/.env.production \
  --file docker-compose.prod.yml up --detach --no-build --pull never
```

After a migration, only run the old app if compatibility has been verified.
If schema/data changes make it incompatible, stop writes and use an approved
coordinated restore into verified targets; preserve the failed release and
diagnostics. Update `deployed-sha` only after the chosen application revision
is verified. The workflow does not automatically roll back because that may
be unsafe after migrations or new writes.

The workflow records failure diagnostics with mode `600` under
`/opt/mitra-beos/deploy-failure-<commit-sha>.log`. Diagnose from those logs,
container health, the Caddy journal, and deployment SHA; do not print the
production environment file.
