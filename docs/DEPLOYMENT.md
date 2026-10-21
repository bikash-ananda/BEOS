# Production deployment

The production deployment runbook for `https://mitrasolution.com.np` is
[production-deployment.md](./production-deployment.md). It covers the current
Ubuntu 24.04 VPS topology, host-level Caddy, GitHub Actions, secrets, migration
approval, health checks, and recovery.

For coordinated PostgreSQL and uploaded-file backups, see
[BACKUP_RESTORE.md](./BACKUP_RESTORE.md). Do not use an older deployment
procedure that publishes ports 80/443 from Docker or replaces the host Caddy
configuration.
