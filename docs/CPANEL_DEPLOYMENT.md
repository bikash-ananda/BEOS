# cPanel Deployment: Mitra and BEOS

This project is a Node.js monorepo, not a static website. The public Mitra site
and BEOS workspace are served by Next.js; the API is a separate NestJS
application and needs PostgreSQL plus writable persistent file storage.

## Confirmed cPanel configuration

- Public domain: `https://bikashengineering.com.np`
- Git checkout: `/home2/bikashbh/repositories/BEOS`
- API application root: `/home2/bikashbh/repositories/BEOS/apps/api`
- API application URL: `/api-internal`
- API Node.js runtime: production, Node.js `22.23.2`

The public domain must be connected to a second Node.js application rooted at
`/home2/bikashbh/repositories/BEOS/apps/web`, mounted at `/`, using Node.js 22
and the `server.cjs` startup file. Keep the Git checkout outside `public_html`;
the public domain must proxy to the running Next.js app rather than show the
repository or a directory listing. Disable directory indexes in the domain's
document root as an immediate precaution.

## Configure the applications

1. Keep one Git checkout of the repository at the path above. Pull changes from
   the reviewed GitHub branch into this checkout using cPanel Git Version
   Control.
2. In cPanel Terminal, from the repository root, enable the required Node.js
   version and install the locked workspace dependencies:

   ```sh
   cd /home2/bikashbh/repositories/BEOS
   corepack enable
   corepack pnpm install --frozen-lockfile
   ```

3. Build from the **repository root** so pnpm can resolve workspace packages:

   ```sh
   BACKEND_URL=https://bikashengineering.com.np/api-internal corepack pnpm build
   ```

   Next.js records its rewrite configuration as part of the production build.
   Also set the web application's `BACKEND_URL` to the same value in cPanel.
4. Configure the API Node.js application:
   - Application root: `/home2/bikashbh/repositories/BEOS/apps/api`
   - Application URL: `/api-internal`
   - Startup file: `dist/main.js`
   - Environment variables:
     - `NODE_ENV=production`
     - `WEB_ORIGIN=https://bikashengineering.com.np`
     - `DATABASE_URL` from the cPanel database service or external database
     - `AUTH_ACCESS_SECRET` generated securely on the server, for example with
       `openssl rand -base64 48`
     - `AUTH_COOKIE_SECURE=true`
     - `FILE_STORAGE_PATH` set to an absolute, writable, persistent directory
       outside the Git checkout
     - `TRUST_PROXY_HOPS` set to the exact trusted proxy count confirmed by
       your host
     - Optional `LOG_LEVEL`, file size, quota, and rate-limit settings from
       [DEPLOYMENT.md](./DEPLOYMENT.md)
   - Let cPanel provide `PORT`; leave `API_PORT` unset unless the host
     specifically requires a fixed port. The API now uses `PORT` when
     `API_PORT` is not set.
5. Configure the public web Node.js application:
   - Application root: `/home2/bikashbh/repositories/BEOS/apps/web`
   - Application URL: the domain root `/`
   - Startup file: `server.cjs`
   - Environment: `NODE_ENV=production` and
     `BACKEND_URL=https://bikashengineering.com.np/api-internal`
   - Let cPanel provide `PORT`.
6. Confirm the hosting account provides PostgreSQL 16 or a reachable external
   PostgreSQL service. Set `DATABASE_URL` in the API application's environment.
   Set `FILE_STORAGE_PATH` to a writable, persistent directory outside the Git
   checkout and `public_html`; back it up with the database.
7. Enable HTTPS for the root domain, then restart the API and web applications
   from cPanel.

Do not put production secrets in Git, `.env` files committed to the repository,
or screenshots. Do not expose the API application's private storage directory
through the web root.

The cPanel Node.js application environment is separate from the Terminal
environment. Configure the variables in each Node.js application's cPanel
environment settings. For a production migration or administrator bootstrap
run from Terminal, supply the required secrets through a secure, temporary
shell session; do not put them in a command saved to shell history or in a
tracked file. Never copy the local `.env.example` values into production.

## Verify and diagnose

Check these endpoints after restarting the applications:

- `https://bikashengineering.com.np/` — Mitra public site
- `https://bikashengineering.com.np/robots.txt` — crawl policy
- `https://bikashengineering.com.np/sitemap.xml` — canonical sitemap
- `https://bikashengineering.com.np/api-internal/api/v1/health` — API liveness
- `https://bikashengineering.com.np/api-internal/api/v1/ready` — API and
  database readiness

If cPanel shows **Started** but the API health URL returns `503`, open the
application's stderr/error log in cPanel. Check that the `dist/main.js` startup
file exists, the app was built from the repository root, `PORT` was passed to
the API process, and required production environment values are configured.
Use the readiness endpoint and API log to distinguish database/configuration
failures from the process listener. Do not share secrets from the log.

## Publishing public images

There is no public Mitra image-management screen in BEOS. The BEOS Files page
stores private, access-controlled workspace documents and must not be used as
a public image host. Until a separate public content-management feature is
implemented, add approved, optimized images under `apps/web/public/mitra/`,
reference them from the public site, then rebuild and redeploy the web app.

## Updating from GitHub

Only deploy a reviewed, pushed Git revision. After pulling that revision in
cPanel Git Version Control, run the locked install and root build above, apply
any approved Prisma migrations using the production procedure in
[DEPLOYMENT.md](./DEPLOYMENT.md), and restart both Node.js applications.
Take the coordinated database and file backup before production migrations.
