# MITRA Master Development Backlog

Last updated: 2026-11-28

This is the master scope and dependency baseline for MITRA, the internal
operating platform of Bikash Engineering Pvt. Ltd.

## Locked product decisions

- Platform: internal company platform for Bikash Engineering only.
- Market: support the company's own Nepal and international operations.
- SaaS: no multi-tenant SaaS or white-label product in the current scope.
- External access: customer/supplier access only through specific, permission-
  limited workflows when approved.
- AI: high automation for permitted routine work; risk-based approval for
  financial, security, personnel, external-commitment, and destructive actions.
- Clients: responsive web/PWA and native Android/iOS using shared APIs.
- Architecture: preserve and extend the existing Next.js, NestJS, PostgreSQL,
  Prisma, pnpm modular monolith.
- Product name: MITRA. The repository may retain legacy identifiers during a
  controlled migration.

## Priority definitions

- P0: foundation, security, data integrity, or release blocker.
- P1: core company operations required for a complete internal platform.
- P2: advanced operational capability and mobile/IoT expansion.
- P3: optimization and longer-term intelligence.

## Status definitions

- Not Started
- Ready
- In Progress
- In Review
- Blocked
- Done (only after acceptance criteria and evidence are met)

## Phase 0 — Existing repository audit and stabilization

**Priority:** P0  
**Depends on:** None

| ID | Implementation task | Acceptance criteria |
|---|---|---|
| MITRA-001 | Reconcile product name and internal-only product scope across documentation | README, product definition, engineering rules, and roadmap consistently define MITRA for Bikash Engineering |
| MITRA-002 | Map existing API, web, database, tests, and integrations | Inventory identifies existing, partial, missing, and unverified capabilities |
| MITRA-003 | Stabilize current API and web code | Type checks, lint, tests, and production builds pass for the changed baseline |
| MITRA-004 | Review Prisma schema and migration chain | No unreviewed schema drift; migrations are additive/safe and documented |
| MITRA-005 | Review authorization and sensitive data boundaries | Backend permission checks cover protected operations and records |
| MITRA-006 | Review deployment, secrets, logs, backup and restore | Runbooks are current; recovery process is documented and testable |
| MITRA-007 | Remove or isolate confirmed dead/duplicate code | No active references are broken; existing migration history is preserved |
| MITRA-008 | Publish evidence-based audit report | Every existing module has status, gaps, dependencies, and evidence |

**Phase exit:** Current system is buildable, documented, permission-aware, and
has a known migration/deployment baseline. Do not reset or destructively alter
the database.

## Phase 1 — Core MITRA platform

**Priority:** P0  
**Depends on:** Phase 0

| ID | Implementation task | Acceptance criteria |
|---|---|---|
| MITRA-101 | Complete company, branch, department, team and employee model | Employees and records have valid organizational scope |
| MITRA-102 | Complete RBAC and access lifecycle | Backend enforces role/action/resource permissions; revocation is effective |
| MITRA-103 | Central company settings | Validated settings have clear scope and audit history |
| MITRA-104 | Shared audit and activity history | Material changes record actor, action, target, timestamp and outcome |
| MITRA-105 | Notification service | Persistent, deduplicated notifications and read state |
| MITRA-106 | Secure document management | Upload, download, version/metadata and scope permissions are enforced |
| MITRA-107 | Workflow and approval engine | Configurable approvers, status transitions, delegation and audit |
| MITRA-108 | Universal search | Search results respect the requesting employee's permissions |
| MITRA-109 | Role-based dashboard | Metrics derive from persisted company data and permission scope |
| MITRA-110 | Localization and regional settings foundation | Currency, timezone, date, number and locale handling are explicit |

**Phase exit:** New modules can reuse a stable identity, authorization,
organization, audit, document, notification, workflow, and search foundation.

## Phase 2 — Company business operations

**Priority:** P1  
**Depends on:** Phase 1

### CRM and Sales

| ID | Task | Acceptance criteria |
|---|---|---|
| MITRA-201 | Leads, customers, contacts and opportunities | Complete lifecycle, ownership, source and history |
| MITRA-202 | Sales pipeline and follow-ups | Stage transitions, reminders and activity history |
| MITRA-203 | Quotations and revisions | Versioned quotations, validity, items, tax configuration and PDF |
| MITRA-204 | Quotation approval and sales orders | Approval is enforced; approved quote converts without data loss |
| MITRA-205 | Contracts and customer interaction records | Documents, decisions and communication are linked and access-scoped |

### Projects and Engineering

| ID | Task | Acceptance criteria |
|---|---|---|
| MITRA-211 | Project templates, WBS, tasks and dependencies | Planned work, ownership and due dates are traceable |
| MITRA-212 | Milestones and deliverables | Completion and overdue status derive from records |
| MITRA-213 | Resource, budget and expense allocation | Project cost and budget variance are traceable |
| MITRA-214 | Engineering drawings and revision control | Revision history, approval and document links are retained |
| MITRA-215 | BOM, inspection, testing and commissioning | Material and test evidence links to the relevant project/asset |
| MITRA-216 | Field reports and measurements | Authorized staff can submit structured field evidence |

### Inventory and Procurement

| ID | Task | Acceptance criteria |
|---|---|---|
| MITRA-221 | Product, component, equipment and SKU master | Unique identifiers, units and technical attributes |
| MITRA-222 | Warehouse and stock ledger | Every receipt, issue, transfer and adjustment is traceable |
| MITRA-223 | Batch, serial and stock reservation | Traceability and reservation/release rules work |
| MITRA-224 | Supplier and purchase requisition | Supplier records and approved internal requests |
| MITRA-225 | RFQ, supplier comparison and purchase orders | Quotes are comparable; purchase orders require approval |
| MITRA-226 | Goods receipt and stock reconciliation | Received quantities and discrepancies are recorded |
| MITRA-227 | Reorder and demand planning | Thresholds and suggested replenishment are explainable |

### Finance and Accounting

| ID | Task | Acceptance criteria |
|---|---|---|
| MITRA-231 | Chart of accounts and general ledger | Balanced journal entries and immutable posted history |
| MITRA-232 | Sales invoices and customer receipts | Invoice/payment allocation and outstanding balance are correct |
| MITRA-233 | Supplier bills and payable tracking | Purchase liabilities and payment status are traceable |
| MITRA-234 | Expenses, budgets and cost centres | Approval and project/department cost allocation |
| MITRA-235 | Bank reconciliation | Matched/unmatched statement lines are reviewable |
| MITRA-236 | Financial statements and tax configuration | Reports reconcile to ledger; tax rules are jurisdiction-validated |

### People, Service and Assets

| ID | Task | Acceptance criteria |
|---|---|---|
| MITRA-241 | Employee lifecycle, attendance, leave and timesheets | Approved employee records and attendance history |
| MITRA-242 | Recruitment, onboarding and training records | Controlled employee lifecycle and document access |
| MITRA-243 | Service tickets, SLA and technician assignment | Ticket lifecycle and response/resolution tracking |
| MITRA-244 | Installation, warranty and AMC | Service coverage and renewal dates are traceable |
| MITRA-245 | Asset registry and maintenance | Ownership, condition, maintenance and calibration history |

**Phase exit:** The company can manage its principal sales, project, purchasing,
stock, accounting, people, service, and asset workflows using connected records.

## Phase 3 — MITRA AI agent system

**Priority:** P1  
**Depends on:** Phase 1; each specialist agent also depends on the relevant
business module and its stable APIs.

| ID | Task | Acceptance criteria |
|---|---|---|
| MITRA-301 | Agent registry and lifecycle | Agents have identity, purpose, enabled state and scoped capabilities |
| MITRA-302 | Central Coordinator | Classifies requests, plans work, routes tasks and supervises outcomes |
| MITRA-303 | Specialist agent runtime | Agents execute bounded tasks through documented contracts |
| MITRA-304 | Permission-controlled tool registry | Every tool checks user/agent permissions server-side |
| MITRA-305 | Durable queue and execution recovery | Retry, timeout, idempotency and failure recovery are supported |
| MITRA-306 | Agent-to-agent delegation | Delegation is traceable and bounded by task scope |
| MITRA-307 | Company knowledge and memory | Retrieval respects organizational permissions and source references |
| MITRA-308 | Risk-based approval gates | Sensitive actions cannot execute without required approval |
| MITRA-309 | Model routing and cost controls | Provider fallback, usage limits and cost visibility |
| MITRA-310 | Scheduled and event-triggered automation | Triggers are deduplicated, observable and permission-checked |
| MITRA-311 | Agent audit, traces and evaluation | Inputs, decisions, tools, outputs, failures and quality are measurable |
| MITRA-312 | Agent operations dashboard and sandbox | Administrators can monitor, pause and safely test agents |

**Automation policy:** AI may autonomously search, summarize, classify, draft,
prepare reports, create routine reminders, and perform other low-risk actions
within explicit permissions. Payments, posting/reversals, purchases above
approved limits, refunds, external contractual commitments, employee access
changes, security configuration, and destructive operations require the
defined human approval. AI never receives unrestricted database credentials.

## Phase 4 — Engineering, IoT and automation

**Priority:** P2  
**Depends on:** Phase 1, asset/project foundations, and AI platform where AI is used.

| ID | Task | Acceptance criteria |
|---|---|---|
| MITRA-401 | Device registry and lifecycle | Device identity, ownership, location and status |
| MITRA-402 | Device authentication and provisioning | Unique credentials, rotation and revocation |
| MITRA-403 | MQTT/telemetry ingestion | Authenticated, validated and timestamped sensor data |
| MITRA-404 | Time-series storage and dashboards | Historical measurements and aggregation |
| MITRA-405 | Alerts and event rules | Configurable thresholds, deduplication and acknowledgement |
| MITRA-406 | Authorized remote commands | Command authorization, delivery and device acknowledgement |
| MITRA-407 | Firmware/OTA management | Signed/versioned firmware, staged rollout and rollback |
| MITRA-408 | Greenhouse, agriculture and irrigation | Sensor monitoring and controlled automation |
| MITRA-409 | Energy and solar monitoring | Power/energy metrics and reports |
| MITRA-410 | Robotics, camera and wildlife integrations | Secure device integrations and event records |
| MITRA-411 | Predictive maintenance | Explainable predictions backed by device/asset history |

## Phase 5 — Mobile applications and field workflows

**Priority:** P2  
**Depends on:** stable APIs and the relevant Phase 2 workflows.

| ID | Task | Acceptance criteria |
|---|---|---|
| MITRA-501 | Mobile API contract and shared authentication | Mobile clients use the same server-side authorization |
| MITRA-502 | Responsive web/PWA completion | Supported desktop, tablet and mobile layouts |
| MITRA-503 | Native Android and iOS foundation | Signed development builds and supported release process |
| MITRA-504 | Secure mobile sessions and storage | Tokens/secrets stored using platform security facilities |
| MITRA-505 | Push notifications | User-controlled, permission-aware notifications |
| MITRA-506 | Offline field capture and sync | Conflict-aware queue, retry and visible sync status |
| MITRA-507 | QR/barcode scanning | Stock, asset and device lookup/actions are permission-checked |
| MITRA-508 | Field engineer/technician workspace | Assignments, measurements, photos, service and inspection reports |
| MITRA-509 | Mobile approvals | Authorized actions are confirmed and audited |

## Phase 6 — Intelligence and internal operational optimization

**Priority:** P2–P3  
**Depends on:** stable, sufficiently complete business data and AI governance.

| ID | Task | Acceptance criteria |
|---|---|---|
| MITRA-601 | Executive and departmental BI | Metrics reconcile to source records and permissions |
| MITRA-602 | Custom and scheduled reports | Reproducible filters, access controls and delivery logs |
| MITRA-603 | Revenue, cost and project profitability | Calculations reconcile to finance/project ledgers |
| MITRA-604 | Demand, cash-flow and workload forecasting | Forecasts include assumptions and confidence/limitations |
| MITRA-605 | Anomaly detection | Alerts provide evidence and avoid unreviewed automatic financial action |
| MITRA-606 | Infrastructure and backup operations dashboard | Health, capacity, backup and recovery status are visible |

## Cross-phase P0 security and reliability requirements

These are mandatory throughout all phases:

- Backend-enforced authentication, RBAC and record-level access.
- MFA/session controls for privileged accounts where supported.
- API rate limiting and abuse protection.
- Secure file validation, storage, access and download.
- Secrets kept out of source control and client bundles.
- Automated database and file backups with restore drills.
- Safe, reviewed migrations; never reset or destructively alter production data.
- Structured logs, health checks, metrics and error monitoring.
- Dependency and container vulnerability checks.
- Audit history for sensitive business and AI actions.
- Data retention and deletion policies.
- Load/performance tests for agreed usage levels.

## Definition of Done

A task is Done only when all applicable items are complete:

1. Implementation is integrated into the existing architecture.
2. Database migration is reviewed and safe.
3. API validation and backend authorization are enforced.
4. UI/mobile workflow has loading, empty, error and permission states.
5. Unit and integration tests pass; E2E tests cover critical user journeys.
6. Security and audit requirements are met.
7. Documentation and operational notes are updated.
8. CI evidence or a reviewable test report is linked to the task.

A schema model or placeholder screen alone does not count as a completed
business capability. Existing functionality must be reused and extended rather
than rebuilt without evidence of need.
