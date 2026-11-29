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

## Remaining enterprise readiness work
The master prompt's Phase 2 scope is Advanced Operations, QA & Analytics, documented above. API migration and the other listed work remain follow-on production readiness tasks; the older mapping below is retained as a roadmap reference and is not a claim that the UI has migrated to the API.

| Phase | Scope | Exit criteria |
|---|---|---|
| Follow-on | Connect the web UI to the NestJS API; migrate local JSON to managed PostgreSQL; add refresh tokens and full RBAC | Server enforces tenant and permission boundaries; session/revocation tests pass |
| 3 | Products and RFC core | Persistent audited records, ownership, lifecycle transition rules and approvals |
| 4 | Import/export | Validated templates, dry runs, row errors, authorized exports |
| 5 | BRD, FRD, stories, acceptance criteria, Zero Hour | Versioned traceability and sign-off before development |
| 6 | SIT and QA | Test suites, execution evidence and requirement coverage |
| 7 | Defects | Severity, assignment, retesting and closure workflow |
| 8 | UAT | Business approvals, evidence and acceptance gates |
| 9 | Telecom configuration | Versioned commercial and technical product configuration |
| 10 | Billing and pre-bill validation | Reconciliation rules, discrepancies and evidence |
| 11 | Revenue assurance | Leakage checks, exceptions and ownership |
| 12 | Release and production validation | Release approvals, rollback plans, post-production verification and closure |
| 13 | AI assistance | Human-reviewed drafts, permission-aware retrieval, evaluations and data controls |
| 14 | Search and reports | Permission-filtered search, reporting, saved filters and exports |
| 15 | Automation integrations | Redis/BullMQ where needed, idempotent jobs, retries and webhooks |
| 16 | Enterprise hardening | Playwright workflows, API/security tests, accessibility, monitoring, backup/restore drills and deployment documentation |

## Architecture decisions
Target: Next.js → NestJS REST API → Prisma → PostgreSQL. Add shared contract packages when the API is introduced. Add Tailwind/shadcn, TanStack Query, React Hook Form/Zod, Recharts and Zustand only as corresponding needs arise; they are not installed or claimed as implemented in this foundation. Never use the local-storage prototype as authentication or secure business persistence.

Before production define the identity provider, role/permission matrix, tenant boundaries, approval authority, retention and deployment target. Confirm actual telecom billing integrations, business-approved variance rules and lifecycle gate rules with product owners. These missing business requirements should not be invented as production policy.

## Framework references
- Next.js release information: https://nextjs.org/blog/next-16-2
- NestJS runtime setup: https://docs.nestjs.com/first-steps

Dependencies were requested from npm stable/latest and should be pinned to resolved versions after install. package-lock.json records the complete dependency graph.
