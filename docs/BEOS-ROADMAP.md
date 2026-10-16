# BEOS Roadmap - Bikash Engineering

Disciplines served: electrical, electronic, IoT, mechanical, civil, architecture, plus R&D. Core goal: innovation.
Nepal-specific tax, payroll and statutory rules below (VAT, TDS, SSF, Bikram Sambat fiscal year) must be confirmed with the company accountant before implementation.

## Done or in progress
- Identity, RBAC, audit, files, communication, meetings, tasks
- Customers API (permissions, validation, audit)
- Projects: schema, analytics engine (progress, cost by category, profit, CPI/SPI, forecast, health), services

## Project delivery workspace
- [x] Add project routes, access checks, role permissions, and finance approvals.
- [x] Link tasks to projects and filter the task list by project.
- [x] Add the project register and detail workspace for milestones, team,
      budget, expenses, revenue, and calculated analytics.
- [x] Show the user's accessible projects on the workspace dashboard.
- [ ] Add milestone assignment to tasks and portfolio metrics for project
      health, late delivery, margin, and receivables.
- [ ] Add scheduled health snapshots and overdue alerts for project managers.

## Phase 2 - Finance and accounting
1. Chart of accounts, fiscal years (BS and AD), periods and period lock
2. Double-entry journal engine (balanced entries enforced server-side, reversal instead of edit)
3. Sales invoices from project revenue lines, receipts, credit notes
4. Purchase bills, supplier payments, payables ageing
5. VAT and TDS handling, tax reports
6. Bank and cash accounts, reconciliation
7. Expense claims by employees with approval
8. Financial reports: trial balance, profit and loss, balance sheet, cash flow, receivables and payables ageing, project profitability from the ledger
9. Rule: project costs and revenue post to the ledger automatically; project analytics then reads reconciled figures

## Phase 3 - Sales and estimation
1. Leads and opportunities (pipeline stages, follow-ups, win/loss reasons)
2. Estimating with Bill of Quantities: rate library per discipline (materials, labour, equipment), markup, contingency
3. Quotations with versions, approval chain, PDF, validity dates
4. Quotation accepted -> sales order -> project with budget lines created automatically from the BOQ
5. Contracts, variation orders and change requests, retention and milestone billing

## Phase 4 - Engineering delivery
1. Document control: drawings and specs with revisions, status (draft, review, approved, issued), transmittals, approval trail
2. RFI and submittal tracking; design review checklists per discipline
3. Site: daily reports, inspections, punch lists, photos, measurements, GPS, offline-capable mobile web app
4. Subcontractors: orders, measurement sheets, interim payment certificates, retention
5. Timesheets by project and discipline; utilization and resource planning
6. Quality (QA/QC checklists, non-conformance reports) and HSE incident register
7. Technical report generator (inspection, commissioning, test reports)

## Phase 5 - Procurement, inventory, assets
1. Suppliers, purchase requests -> orders -> receiving -> bills (three-way match)
2. Stock by warehouse and project, reservations, stock movements, reorder levels
3. Equipment and tools register: calibration and maintenance schedules, assignment, depreciation
4. Fabrication and assembly work orders for mechanical and electronics jobs, with bill of materials

## Phase 6 - HR and payroll
1. Employee records and documents, contracts, probation, training and certifications (license expiry alerts)
2. Attendance (including site check-in), leave, holidays (Nepal calendar)
3. Payroll with allowances, deductions, SSF and income tax, payslips
4. Performance goals tied to project and innovation contributions

## Phase 7 - Service and AMC
1. Service requests and tickets with SLA timers
2. Installed-asset register per customer, AMC contracts, visit scheduling, technician dispatch
3. Service reports, spare-part usage, recurring AMC invoicing

## Phase 8 - IoT platform
1. Device registry (ESP32, ESP32-S3, sensors), provisioning, per-device credentials
2. Telemetry ingestion over MQTT/HTTPS into a time-series store, retention policy
3. Dashboards (greenhouse, agriculture, energy monitoring, wildlife cameras), thresholds and alerts
4. OTA firmware management with staged rollout and rollback
5. Link devices to customer assets, AMC contracts and service tickets
6. Anomaly detection and predictive maintenance feeding service tickets

## Phase 9 - Innovation and R&D (core goal)
1. Idea backlog with voting and stage-gate (idea, feasibility, prototype, pilot, product)
2. Experiment and prototype log: hypotheses, results, bill of materials, cost, photos, files
3. R&D budget and time tracking per initiative; ROI view
4. IP register: patents, trademarks, design registrations, deadlines
5. Grants and funding tracker
6. Lessons learned and company knowledge base searchable by the BEOS assistant

## Phase 10 - AI assistant (controlled)
1. Permission-aware search across projects, documents and knowledge
2. Draft reports, quotations and summaries as suggestions only, clearly marked, with sources
3. Cost and schedule risk warnings from the analytics engine
4. All AI actions audited; no automatic financial or safety decisions

## Cross-cutting (build alongside)
- Workflow and approval engine (reusable: costs, quotations, leave, purchases, documents)
- Notifications (in-app, email) and reminders
- Global search, saved filters, CSV/Excel/PDF export
- Customer portal: project progress, documents, invoices
- Nepali and English UI, BS/AD dates
- Backups with restore drills, monitoring, rate limits, security reviews, automated tests in CI
