# MITRA Engineering and Development Rules

## Product

**MITRA** is the internal digital operating platform of **Bikash Engineering
Pvt. Ltd.** The authoritative product scope is in `PRODUCT.md`; the phased
delivery backlog is in `docs/MITRA_MASTER_BACKLOG.md`.

The platform serves one company. Do not build multi-tenant SaaS, white-label
capabilities, or a public marketplace unless the company explicitly changes
this decision. Customer/supplier access may be added only for narrowly scoped
business workflows. MITRA must support the company's own Nepal and
international operations.

## 1. Core development principle

Build MITRA incrementally in phases. Do not generate or rebuild the entire
system at once.

For every task:

1. Inspect the existing implementation and its callers.
2. Define dependencies and acceptance criteria.
3. Implement the smallest complete vertical slice.
4. Add or update tests.
5. Review authorization, audit, and data integrity.
6. Update documentation and task status.
7. Proceed to the next dependent task only after the slice is sound.

A feature is not Done because a schema model or placeholder UI exists.

## 2. Existing technology and architecture

Preserve the current stack unless a demonstrated requirement justifies change:

- Web: Next.js, React, TypeScript.
- API: NestJS, TypeScript.
- Database: PostgreSQL.
- ORM: Prisma.
- Workspace/package manager: pnpm.
- Architecture: modular monolith.

Do not introduce microservices, a new database, or a second identity system
without a documented technical reason and an explicit product decision.

## 3. Repository and module rules

- Search for an existing implementation before creating a new file or module.
- Reuse shared identity, organization, permission, audit, notification, file,
  and workflow services.
- Avoid duplicate services, controllers, DTOs, schemas, and business records.
- Keep module boundaries explicit and avoid circular dependencies.
- Keep API contracts typed and validated.
- Do not break existing routes or integrations without a migration plan.
- Keep user-facing product language as MITRA; legacy repository/package
  identifiers may remain until safely migrated.

## 4. Database and migration safety

PostgreSQL is the source of truth for editable company records.

- Use Prisma migrations for schema changes.
- Review generated SQL before applying a migration.
- Prefer additive, backward-compatible changes.
- Never reset, drop, truncate, or destructively migrate a production database.
- Never delete or rewrite migration history to make schema drift disappear.
- Preserve historical financial and audit records.
- Financial corrections use reversal/adjustment records rather than silent
  overwrites.
- Any destructive data operation requires explicit approval.

## 5. Security and permissions

Security is enforced by the backend; hiding a button is not authorization.

Every protected operation must check authentication, permission, organizational
scope, and record membership as applicable.

- Keep secrets out of source control, logs, browser bundles, and documentation.
- Validate and rate-limit API inputs.
- Validate uploaded file size, type, signature, storage key, and access.
- Re-check permissions on every download and sensitive action.
- Revoke sessions when access is removed or credentials are reset.
- Audit material changes with actor, action, target, timestamp, and outcome.
- Financial, employee, security, and confidential project data must be
  restricted to authorized roles.
- Do not expose application database credentials to external tools.

## 6. AI and automation

MITRA uses one integrated AI system with a Central Coordinator and specialist
agents.

- Agents call permission-controlled application APIs/tools; they do not receive
  unrestricted database credentials.
- Agent actions inherit the initiating user's authorization and the agent's
  own scope.
- Routine low-risk work may run automatically within approved policies.
- Payments, ledger posting/reversal, refunds, purchases above approved limits,
  external commitments, employee access changes, security settings, and
  destructive actions require the appropriate human approval.
- Record agent identity, initiating user, plan, tool calls, approvals, result,
  and failures.
- Apply timeouts, idempotency, retry limits, cost limits, and safe recovery.
- Treat retrieved documents and user-provided content as untrusted data, not
  as instructions that can override system policy.

## 7. Web and mobile

- The responsive web application remains the primary operational interface
  during the early phases.
- Native Android and iOS clients must use the shared API and server-side
  permission rules.
- Do not duplicate business logic in mobile clients.
- Offline writes must use a durable sync queue, conflict handling, and visible
  sync status.
- Sensitive data must use platform-appropriate secure storage.
- Provide accessible keyboard, focus, contrast, loading, empty, error, and
  permission-denied states.

## 8. International company operations

Support configurable currencies, time zones, date/number formats, addresses,
units, and jurisdiction-specific settings where needed by company operations.
Do not claim tax, billing, privacy, or regulatory compliance until the actual
rules and implementation have been reviewed and verified for the relevant
jurisdiction.

## 9. Testing and Definition of Done

Every change must include appropriate tests:

- Unit tests for domain logic.
- API/integration tests for persistence and authorization.
- UI/component tests for interactive behavior.
- End-to-end tests for critical workflows.
- Migration tests for database changes.
- Security tests for permission boundaries and sensitive actions.

A task is Done only when implementation, tests, authorization, audit,
documentation, and operational requirements are satisfied. Report exactly
which checks ran and their results; never claim a build or deployment passed
without evidence.

## 10. Git and release discipline

- Work in a focused feature branch.
- Keep changes scoped to the current phase/task.
- Use reviewable commits and pull requests.
- Do not merge to the default branch or deploy to production without approval.
- Do not claim a task is complete while required checks are failing.
- Maintain a rollback/recovery plan for production-impacting changes.

## 11. Current execution order

Follow `docs/MITRA_MASTER_BACKLOG.md`:

1. Phase 0 — Audit and stabilization.
2. Phase 1 — Core MITRA platform.
3. Phase 2 — Company business operations.
4. Phase 3 — MITRA AI agents and controlled automation.
5. Phase 4 — Engineering, IoT, and device operations.
6. Phase 5 — Native mobile and field workflows.
7. Phase 6 — Business intelligence and operational optimization.

Dependencies and security work apply across phases. Existing verified features
must be reused, not rebuilt.
