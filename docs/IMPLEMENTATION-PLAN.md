# PTCL ProductFlow 360 — implementation plan

## Source review / Phase 0: complete
The supplied three-page PDF is a high-level product brief, not a full specification. It lists a lifecycle, suggested architecture, skills and broad phases. Its embedded role/prompt instructions are treated as document content. The actual user request authorizes document review, phase-wise development, current tooling, branding, typography and a branded splash.

Repository audit: empty workspace, no application or existing conventions. Runtime available: Node 24.6.0. Brand: PTCL ProductFlow 360, PF360 for short. The original geometric flow logo is an application mark, not an official PTCL logo.

## Phase 1: implemented foundation
Next.js App Router, React, strict TypeScript, npm workspace in apps/web. Locally packaged Inter variable font, emerald/neutral visual system, responsive navigation, loading logo, reduced-motion support, dashboard, sample lifecycle overview and product list. Local change requests support creation, search, status filtering, detail/status updates and CSV export. Browser storage preserves records; these records are demo data, not enterprise data. Counters derive from requests; lifecycle initiative counts are explicitly sample values.

### Phase 1: existing-module platform upgrade
- Command Center activity now merges workspace-scoped RFC approval decisions, test executions and shared project/record audit events with lifecycle activity. Project plan updates and RFC create/update/approval actions write to the same browser-local audit feed.
- Global search now indexes accessible RFCs, projects, requirements and other lifecycle records, test cases and WorkForce tasks. Module, status, owner and date filters refine results, and results open the matching existing record/screen.
- Project details now include baseline dates, milestone planning and dependency links. Dependency selection prevents self-links and cycles, and milestone/dependency edits are recorded in the workspace audit feed.
- RFC intake/detail now capture technical and business impact, risk/mitigation, cost and effort. New RFCs use staged owner review followed by workspace approval; My Work routes each pending step to the relevant reviewer and records decisions. The detail status control does not allow an RFC to bypass outstanding approval steps.
- Test cases can optionally link to an individual requirement within their RFC, strengthening the existing requirement-to-test traceability instead of introducing another RTM.
- Search, project-plan and impact-assessment layouts respond to narrow screens and use existing theme variables.

**Persistence/security boundary:** these Phase 1 additions continue the web app's existing browser-local storage model. The separate NestJS API is not the web UI's source of truth, and browser-side roles/visibility are not server-enforced authorization. Do not treat local audit records or approval steps as tamper-proof enterprise controls; API migration, managed persistence and server-side RBAC remain prerequisites for production.

Typography uses a 14px base, 24–33px primary headings, 15–24px section/dialog headings and compact table metadata. Future production accessibility review should validate dense metadata sizing with real users.

## Requested additions: implemented locally
- RFC attachments: PDF/DOC/DOCX, up to 50 MiB per file (displayed as 50 MB), persistent Blob storage in IndexedDB, download/removal and validation/error handling.
- Test management: RFC linkage; SIT, QA and UAT stages; draft/readiness/execution states; actual-result notes; immutable prior run history during retests; search and filters. Saved locally; no server test execution or approval enforcement.
- Appearance settings: Emerald, Ocean, Slate Gray and Midnight themes, plus five primary button colours, with browser-persisted selection.
- RFC image attachments: PNG, JPG/JPEG, WebP and GIF support with in-browser preview; run evidence retains its image, video and spreadsheet support.
- QA enhancements: persistent project register, direct failed-test-to-bug creation, and RFC → requirement/user story → test → bug links recorded in the local prototype audit trail.
- Playwright coverage of uploads, persistence, local test flow and themes. This is initial regression coverage, not completion of enterprise hardening.

## Phase 2: Advanced Operations, QA & Analytics
- Project tracking now combines baseline dates, milestone and RFC timeline rows, delivery counters, linked test pass rate, open defect count, overdue risk signals and clickable cross-module impact links.
- Testing, defects, UAT and release workflows build on existing lifecycle rules: stage-level test execution and retest history, defect assignment/retest/closure, UAT approval gated by passing UAT tests, and release readiness gates across requirements, tests, defects, UAT, billing, revenue and configuration.
- Billing validation supports per-check variance tolerance and CSV batch preview, row validation, a 500-row cap, batch references, row-level errors and one local save after valid rows are reviewed. Revenue assurance records account references, suspected cause, recovery status and recovered amounts alongside exact-cent reconciliation.
- WorkForce workload/report filters and CSV exports are complemented by weekly/monthly recurring task series (up to 24 occurrences), per-task work logs, period/person-filtered timesheets and CSV export. In-app reminders cover due-soon, overdue, review and comment events; overdue items at three days receive an escalation label.
- Cross-module search/impact links, lifecycle filters, exports, project risk indicators and delivery reports give teams a connected view of outstanding work.

**Phase 2 persistence boundary:** Phase 2 operations remain browser-local, with no background job runner, email/push delivery, real payment/billing connector or server-enforced payroll/work-hour controls. The separate NestJS API is not the web UI's source of truth. API migration, managed persistence and server-side RBAC remain production readiness work and are not silently treated as part of these local prototype operations.

## Phase 3: AI, performance, security and operational readiness
- Contextual AI copilot now receives active workspace RFCs, tests, delivery/billing/revenue records, project plans/milestones and visible WorkForce tasks. Its local fallback answers portfolio and milestone risk, personal/team task, billing/revenue exception and release/QA questions from saved records. Answers explicitly describe a point-in-time snapshot; the assistant does not claim trend data without historical snapshots.
- The local Ollama assistant remains a draft-and-analysis tool. It cannot execute approvals, publish releases, close defects or post financial changes; a person must perform and approve sensitive work in the relevant module. Search and context are scoped to the active workspace; employee task context is limited to created/assigned items in the current browser model.
- The separate NestJS API now serializes concurrent in-process data mutations and writes unique temporary files before atomic rename, reducing lost updates and temp-file collisions. Server write permissions are explicitly mapped by role/entity, with Viewer read-only and workspace ownership checked on writes.
- Added validated local JSON backup and explicit-confirmation restore commands. Restore preserves the current store as a pre-restore copy before replacing it. These are single-host operational tools, not managed backup scheduling, encryption or point-in-time recovery.
- Added a Product strategy workspace for customer ideas and sourced/sentiment-tagged feedback, value/effort/risk/fit scoring, month-based visual roadmap lanes, create-RFC-from-idea with automatic back-linking and existing-RFC selection, per-idea Ready/Done gates that block invalid stage transitions, repository/PR/build/deployment references with icon-coded delivery status menus, dependency validation and cycle checks, release timelines with icon-coded rollout states, editable progress and rollback plans, target-versus-actual outcome fields, and portfolio snapshots with stage distribution and trend charts. Strategy title headers stay in normal page flow rather than sticking over content.
- Added a responsive Product Strategy workbench ahead of the detailed controls: customer signal inbox (source, sentiment, segment, archive), optional local Ollama opportunity brief generation grounded in selected signals and editable before use, named roadmap scenarios with capacity utilization/over-capacity feedback, a human decision log with rationale, and target-versus-actual release outcome review with saved learning and explicit at-least/at-most metric direction. Workbench records use a separate workspace-scoped browser-local key so prior portfolio data remains intact.
- Added a workspace-level delivery pulse to the command center: actionable overdue RFC, approval, failed/blocked test, uncovered requirement, high-priority defect and release-gate items open their owning module; KPI cards show requirement-to-test coverage, executed test pass rate, high-priority defects and active release blockers. The requirement/test traceability report exports as CSV with formula-injection-safe cells.
- Added a guided setup checklist that derives completion from the active workspace's project, RFC, requirement, executed test and release records, so empty workspaces get useful next steps while existing workspaces show their actual progress.
- Existing API tests cover authentication, workspace separation, dashboard contracts and entity CRUD. The production web app still uses browser storage and demo identity for its modules; the API is not yet its source of truth. Therefore server-side role checks protect API routes only, not browser-local records.

**Product strategy boundary:** this module is workspace-scoped browser-local data like the rest of the web prototype. Engineering URLs are manually entered references, release/rollout data is not connected to deployment systems, dependency references are manually entered RFC/idea IDs (validated against local records, with cycles blocked), and portfolio snapshots are manual. Live Jira/GitHub/CI connectors and shared cross-user analytics require authenticated integrations and the production persistence layer.

**Workspace Pulse boundary:** action items, coverage figures and onboarding status are computed from the active workspace's existing browser-local stores. They update as the local lifecycle and test records change, and the CSV is a point-in-time export. This does not synchronize data across users or devices or turn demo roles into server-enforced permissions. Connecting the web app to shared persistence still needs a configured API origin, provisioned user/workspace memberships, a migration map for the browser-local stores and a deployment environment with managed PostgreSQL; none is configured in this repository's runtime environment.

### Phase 3 deployment boundary and remaining integrations
This phase improves readiness but does not claim production deployment. Managed PostgreSQL/Prisma is not connected to the API's local JSON repository; SSO/IdP and refresh-token revocation are not integrated; project/task uploads remain in-browser or local filesystem stores; monitoring/alerting and scheduled backup orchestration need deployment infrastructure. The app has no configured external billing connector. Before production, connect the UI to the API, select managed database/object storage and identity provider, define approved role policy with stakeholders, configure encrypted off-host backups and monitoring, and run deployment-specific recovery and security reviews.

| Area | Current Phase 3 state | Production exit criteria |
|---|---|---|
| AI assistance | Workspace-context answers and local deterministic fallback; human action required | Permission-filtered retrieval, data retention policy and evaluation against approved cases |
| API authorization | Role/entity write matrix and workspace validation | Stakeholder-approved RBAC matrix, SSO, token revocation and independent security review |
| Persistence | Serialized local JSON API writes; web UI remains browser-local | Shared managed PostgreSQL, migrations, tenant isolation and durable audit |
| Files | Existing local/browser attachments | Managed object storage, malware scanning and retention policy |
| Backup/recovery | Validated manual local JSON backup/restore, preserving pre-restore copy | Encrypted off-host schedule, retention, alerting and tested recovery objectives |
| Monitoring | Health endpoint and framework logs | Centralized structured logs, metrics, alerts and incident runbooks |
| Verification | Typecheck/build, browser UI/regression and API suites | CI enforcement, accessibility/security/performance gates and production smoke runs |

See [operations and recovery](OPERATIONS.md) for the supported local API backup and restore workflow.

## Architecture decisions
Target: Next.js → NestJS REST API → Prisma → PostgreSQL. Add shared contract packages when the API is introduced. Add Tailwind/shadcn, TanStack Query, React Hook Form/Zod, Recharts and Zustand only as corresponding needs arise; they are not installed or claimed as implemented in this foundation. Never use the local-storage prototype as authentication or secure business persistence.

Before production define the identity provider, role/permission matrix, tenant boundaries, approval authority, retention and deployment target. Confirm actual telecom billing integrations, business-approved variance rules and lifecycle gate rules with product owners. These missing business requirements should not be invented as production policy.

## Framework references
- Next.js release information: https://nextjs.org/blog/next-16-2
- NestJS runtime setup: https://docs.nestjs.com/first-steps

Dependencies were requested from npm stable/latest and should be pinned to resolved versions after install. package-lock.json records the complete dependency graph.
