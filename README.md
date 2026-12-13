# ProductFlow 360

<p align="center"><img src="apps/web/public/logo.svg" alt="ProductFlow 360 logo" width="112" /></p>

<p align="center"><strong>One workspace for product delivery, quality, evidence, and release decisions.</strong></p>

ProductFlow 360 is a PTCL delivery workspace for connecting projects, change requests, requirements, RTMs, test cases, defects, billing validation, revenue assurance, and releases. The current web experience is a **browser-local prototype**. A separate NestJS API exists for development and is **not yet the web application's shared data store**.

![ProductFlow 360 command center showing the delivery navigation, lifecycle, and requests](docs/images/command-center.png)

## At a glance

| Area | What is available now |
| --- | --- |
| Delivery | Workspace-scoped projects, RFCs, requirements, RTMs, tests, defects, approvals, billing, revenue assurance, releases, reports, and evidence. |
| Product strategy | Customer ideas with sourced feedback and sentiment, value/effort/risk/fit prioritization, month-based roadmap lanes, linked RFC creation, per-idea Ready/Done gates, dependency impact and cycle prevention, engineering references, release rollout progress, target-versus-actual outcomes, and portfolio snapshot charts. |
| Collaboration | Invite a PTCL colleague or any email address to a delivery project with a unique, seven-day acceptance link and invitation status. My Work includes role-aware review actions, a local approval audit, traceability gaps, saved RFC views, and notifications. |
| RFC intake | Import an `.eml` file into a prefilled RFC draft; review its extracted subject/body and preserved source attachment before creating the RFC. |
| AI assistant | Product and customer-support modes, local Ollama status, workspace-aware prompts, document/image context, icon-only attachment, project search, send and voice-note controls, and automatic spoken-language transcription. |
| Uploads | RFC and evidence files up to 25 MB each; profile and workspace photos accept images up to 10 MB and are optimized in the browser. |
| Appearance | 20 workspace themes and 30 named primary-action color palettes, saved per browser. |
| Versioning | Manually set major or major.minor record versions (for example `v2` or `v1.2`), with previous and saved snapshots in the record audit history. |
| Phase 1 platform upgrade | Unified search across accessible projects, RFCs, requirements, test cases and WorkForce tasks; filter by module, status, owner and date. Project plans include baselines, milestones and cycle-checked dependencies. RFCs include impact/risk estimates and staged owner/workspace approvals. |
| Phase 2 operations and QA | Project Gantt and risk signals, linked impact review, billing tolerance and CSV batches, revenue leakage recovery tracking, recurring WorkForce tasks, delivery time logs, filtered timesheets, escalation labels, and connected lifecycle reporting. |
| Phase 3 readiness | Context-aware assistant snapshots across projects, WorkForce, QA and finance; API role/entity write checks; serialized local API writes; validated manual backup/restore; explicit deployment limits. |
| Workspace audit | Command Center activity combines local lifecycle, RFC approval, test execution and project-plan events. These browser-local events are useful for demo continuity, not tamper-proof enterprise audit. |
| Access | Employee signup, administrator approval, login, profile, and administrator-reviewed employee password recovery in the browser prototype. Fresh demo browsers generate local-only credentials. |
| Automation | **685 functional cases** in the current suite: 314 UI, 120 API, 100 database persistence, and 151 BDD. |
| Performance | **170 k6 workloads**, with a combined ProductFlow dashboard and native Grafana k6 HTML report. Pass totals depend on the latest local run. |
| Stack | Next.js 16 and React 19 web app; NestJS 12 API with a local JSON development store; TypeScript automation. |

## Product journey

```mermaid
flowchart LR
  W[Workspace and project] --> I[Idea and customer feedback]
  I --> P[Prioritization and roadmap]
  P --> R[RFC / change request]
  R --> Q[Requirement or user story]
  Q --> M[RTM mapping]
  M --> T[SIT / QA / UAT test case]
  T -->|Failed or blocked| D[Defect and evidence]
  D --> F[Fix and retest]
  F --> T
  T -->|Passed| A[UAT approval]
  A --> B[Billing validation]
  B --> V[Revenue assurance]
  V --> L[Release readiness]
  L --> P[Deployment and production verification]
```

The links between records let a delivery team follow a request from its owner and requirements through testing, financial checks, and release. When raising an RFC, select the PTCL product, department, customer segment, delivery project, owner, and due date as separate fields. Product options include Flash Fiber, Enterprise, Smart TV, Voice, CRM, CBS, BI, Maximo / Meximo, One Window, Prisma, E-Ocean, Website, UPTCL App, and EVAM. Department choices include CVM, PD Devices, Product Development, IPTV, Digital, CRM, CBS, IT Planning, Revenue Assurance, Contact Center, BI Data Analyst, and PTCL's other grouped teams. Attach up to 10 PDF, Word, PowerPoint, Excel, image, or supporting files at 25 MB each. Open an RFC to review or download its attachments and continue the linked delivery workflow. The UI also provides search, filtering, import or export where supported, and an audit-oriented activity view.

Lifecycle records can be assigned a manual version using a whole number or major.minor value from 1 through 100 per part (for example `v2`, `v1.2`, or `v2.3`). Every saved change keeps a before/after snapshot in that record's history. Evidence opens in a centered viewer with its own scroll area; the underlying workspace stays fixed until the viewer closes.

## Key screens

| Screen | Main work |
| --- | --- |
| Command Center | Portfolio overview, request pipeline, metrics, alerts, saved project RTMs, and combined workspace activity for RFC decisions, test executions, project planning and lifecycle records. |
| Workspaces and products | Select a workspace, register projects, and browse a workspace-scoped product portfolio. Project detail includes date baselines, milestones, and dependencies with cycle prevention. |
| Product Strategy | Capture an idea and sourced feedback, prioritize by value/effort/risk/fit, place it on a month-based roadmap, and create or link an RFC. Creating an RFC from an idea automatically links it back. Per-idea Ready/Done checks gate stage changes. Dependencies show blockers and prevent cycles. Engineering delivery and release rollout status menus use distinct icons; release plans track progress and compare numeric targets with actual values. Manual portfolio snapshots chart idea, completed release, and escaped-defect counts. |
| Change requests | Create and manage RFCs with product, department, segment, delivery project, status, owner, priority, due date, impact/risk/cost/effort assessment, documents, and linked delivery work. Import `.eml` files into drafts, save named filters, and open an RFC to review or download its attached files. New RFCs use owner review followed by workspace approval in My Work. |
| My Work | Assigned and created WorkForce tasks, private to-dos and rich notes, review inbox, local approval audit, and RFC requirement/test coverage gaps. |
| WorkForce 360 | Team delivery hub with clickable workspace metrics, workload by team, upcoming deadlines, delivery progress, a seven-status task board, calendar, daily planner, standups, team management, workload reports, notifications, and task settings. Tasks support multiple assignees, icon-based team/type/priority/status indicators, evidence, threaded discussion, comment edit/delete, independent comment/activity visibility, deletion history, restore, and export. |
| Project teams | Invite a directory colleague or email address, copy a unique URL or review/send the email draft, then accept or decline from the invited account. |
| Requirements and RTM | Capture requirements, create or import matrices, and connect requirements to test coverage. Test cases can link to an individual requirement. |
| Test Management and Defects | Define cases, execute or retest, record outcomes, view or download evidence, and triage issues. Global search can open a matching case or lifecycle record in its existing module. |
| UAT, billing, revenue, and releases | Review approval and validation records, then check release readiness. |
| AI Assistant | Ask the local Product Copilot about delivery work, attach supported files, record voice notes, or switch to customer-support mode. Voice input defaults to English (Pakistan), with English (US) and Hindi choices. |
| Admin Board | Review employee signups, roles, departments, and employee password reset requests. |

### WorkForce 360 and My Work details

**WorkForce 360** connects team assignments to a shared delivery flow. The Overview shows workspace totals, team workload bars, upcoming deadlines and completion progress; selecting a metric or team opens matching work. The Task Board has lanes for Assigned, Accepted, In Progress, On Hold, Pending Review, Changes Requested and Completed. Task cards and details show status, type, priority, due date, team and assignees with consistent Lucide icons. A task can be assigned to multiple active employees. Evidence supports up to seven files at 50 MB each, including common image, PDF, Office and text formats; browser/device storage limits still apply.

Task details include discussion with commenter identity and timestamps, attachments, and separate **View/Hide comments** and **Show/Hide activity** controls. Deleting a comment leaves an actor/timestamp entry in task activity. Daily Planner, calendar, team standups (yesterday/today/blockers and linked tasks), team management, workload views, performance reports, notification controls and default-priority settings are available from the same module.

**My Work** combines assigned WorkForce tasks with private personal to-dos and private notes. To-dos support status, priority, due date, details, progress notes, comments and file/image attachments; a personal to-do can be sent as a WorkForce task with its context and updates. History and Trash views support recovery, and personal history can be filtered across a two- or three-year window. Rich notes support text styles, fonts, font sizes, colors, alignment, headings, lists, tables, links, images and file attachments. Notes and personal items are saved in this browser; clearing browser storage can remove local data.

### Phase 2: Advanced Operations, QA & Analytics

Project overviews combine baseline and milestone planning with a timeline of linked RFCs, delivery health indicators, test pass rate, overdue work, open defects and clickable links to related requirements, tests and defects. Existing test, defect, UAT and release workflows now feed those project-level signals and release readiness gates.

Billing validation supports a variance tolerance per check and CSV batch imports with preview, row-level validation and a 500-row limit. Revenue assurance records account references, suspected leakage causes, recovery states and amounts. WorkForce supports weekly/monthly recurring task series (up to 24 occurrences), task-level delivery time logs, filtered timesheets and CSV export. In-app reminders surface due dates, overdue work, reviews and comments; tasks overdue by at least three days are marked as escalations.

These Phase 2 operations use browser-local storage, so the reminders run when the app is open and data stays in the current browser. The separate NestJS API is not connected as the web app's source of truth; server-side permissions, background notifications, production billing integrations and managed persistence remain follow-on deployment work.

### Phase 3: AI, security and operational readiness

The copilot can summarize loaded project plans and milestones, WorkForce assignments, billing/revenue exceptions, test coverage, defects and release gates. Its fallback uses saved workspace data and labels results as snapshots; it does not invent historic trends. The assistant can draft analysis but does not execute approvals, releases, defect closures or financial changes. The separate NestJS API serializes local JSON writes and enforces a role/entity write matrix plus workspace checks. Manual backup and explicit-confirmation restore commands are documented in [operations](docs/OPERATIONS.md). These improvements do not connect browser storage to the API or provide SSO, managed database/object storage, off-host scheduled backups, centralized monitoring or production authorization; see the [implementation plan](docs/IMPLEMENTATION-PLAN.md).

### Screen-by-screen screenshots

The Product Strategy screenshot was captured from the fresh production build in Chromium on 13 December 2026. It shows a seeded local idea, roadmap placement, linked RFC, quality gates, delivery status icons, release rollout and portfolio snapshot. The other gallery images document the existing workspace screens. The Command Center lists saved RTMs with their workspace and case count; **Open RTM** selects that matrix in the existing editor so its rows and evidence flow continue there. A first-time browser gets a demo portfolio with 30 change requests, 30 records in each lifecycle board, 30 test cases, a 30-row RTM, and 30 delivery projects. Existing browser data is preserved. Login screenshots contain no password. The additional Midnight-theme WorkForce captures show the contrast pass for the overview, task detail, create-task form, and daily standup; the form is scrollable without a sticky footer covering fields, and feedback layers render above dialogs.

| Login | Sign up | Password recovery | Command Center |
| --- | --- | --- | --- |
| <img src="docs/images/screens/00-login.png" alt="Login screen" width="240"> | <img src="docs/images/screens/00-sign-up.png" alt="Signup screen" width="240"> | <img src="docs/images/screens/00-password-recovery.png" alt="Password recovery screen" width="240"> | <img src="docs/images/screens/01-command-center.png" alt="Command Center screen" width="240"> |

| Products | Change requests | Requirements | Test management |
| --- | --- | --- | --- |
| <img src="docs/images/screens/02-products.png" alt="Products screen" width="240"> | <img src="docs/images/screens/03-change-requests.png" alt="Change requests screen" width="240"> | <img src="docs/images/screens/04-requirements.png" alt="Requirements screen" width="240"> | <img src="docs/images/screens/05-test-management.png" alt="Test management screen" width="240"> |

| Product Strategy | Defects | RTM | UAT approvals |
| --- | --- | --- | --- |
| <img src="docs/images/screens/47-product-strategy.png" alt="Product Strategy with customer idea, roadmap, gates, release rollout, dependencies and portfolio trend" width="300"> | <img src="docs/images/screens/06-defects.png" alt="Defects screen" width="240"> | <img src="docs/images/screens/07-rtm.png" alt="RTM screen" width="240"> | <img src="docs/images/screens/08-uat-approvals.png" alt="UAT approvals screen" width="240"> |

| Defects | RTM | UAT approvals | Telecom configuration |
| --- | --- | --- | --- |
| <img src="docs/images/screens/06-defects.png" alt="Defects screen" width="240"> | <img src="docs/images/screens/07-rtm.png" alt="RTM screen" width="240"> | <img src="docs/images/screens/08-uat-approvals.png" alt="UAT approvals screen" width="240"> | <img src="docs/images/screens/09-telecom-configuration.png" alt="Telecom configuration screen" width="240"> |

| Billing validation | Revenue assurance | Releases | Reports |
| --- | --- | --- | --- |
| <img src="docs/images/screens/10-billing-validation.png" alt="Billing validation screen" width="240"> | <img src="docs/images/screens/11-revenue-assurance.png" alt="Revenue assurance screen" width="240"> | <img src="docs/images/screens/12-releases.png" alt="Releases screen" width="240"> | <img src="docs/images/screens/13-reports.png" alt="Reports screen" width="240"> |

| Workspace tools | Settings | Admin board | Help & resources |
| --- | --- | --- | --- |
| <img src="docs/images/screens/14-workspace-tools.png" alt="Workspace tools screen" width="240"> | <img src="docs/images/screens/15-settings.png" alt="Settings screen" width="240"> | <img src="docs/images/screens/16-admin-board.png" alt="Admin board screen" width="240"> | <img src="docs/images/screens/17-help-resources.png" alt="Help and resources screen" width="240"> |

| Mobile overview | Mobile navigation | Project invitation | AI Assistant |
| --- | --- | --- | --- |
| <img src="docs/images/screens/18-mobile-overview.png" alt="Responsive ProductFlow overview on a mobile screen" width="240"> | <img src="docs/images/screens/19-mobile-navigation.png" alt="Responsive mobile workspace navigation drawer" width="240"> | <img src="docs/images/screens/20-project-invitation.png" alt="Project team invitation with selected colleague email" width="240"> | <img src="docs/images/screens/21-ai-assistant.png" alt="ProductFlow local AI Assistant dialog" width="240"> |

| <img src="docs/images/screens/38-command-center-dark.png" alt="Theme-aware Command Center with clickable workspace metrics in Midnight theme" width="240"> | <img src="docs/images/screens/39-command-center-refresh.png" alt="Command Center refresh using the ProductFlow logo loader" width="240"> | <img src="docs/images/screens/40-mobile-ai-assistant.png" alt="Responsive AI Assistant with icon-only message controls on mobile" width="240"> |

| Mobile change requests |
| --- |
| <img src="docs/images/screens/28-mobile-change-requests.png" alt="Mobile change request cards with separate status, priority, owner, and due date rows" width="240"> |

| My Work |
| --- |
| <img src="docs/images/screens/29-my-work.png" alt="My Work overview with a saved personal to-do, progress updates, notes, and assigned delivery records" width="640"> |

| WorkForce 360 overview | WorkForce task board | WorkForce task detail | Delivery timesheets |
| --- | --- | --- | --- |
| <img src="docs/images/screens/32-workforce-overview.png" alt="WorkForce 360 overview with delivery metrics, team workload, deadlines, and progress" width="240"> | <img src="docs/images/screens/33-workforce-task-board.png" alt="WorkForce task board with status lanes, priorities, assignees, due dates, and task types" width="240"> | <img src="docs/images/screens/34-workforce-task-detail.png" alt="WorkForce task detail with a logged work entry, evidence, comments, and activity" width="240"> | <img src="docs/images/screens/45-workforce-timesheets.png" alt="Delivery timesheets with period and employee filters and export" width="240"> |

| Project milestone planner | Command Center, Midnight theme | ProductFlow logo loading state |
| --- | --- | --- |
| <img src="docs/images/screens/46-project-plan-milestones.png" alt="Responsive project plan with aligned milestone dates, status controls, icons and project metrics" width="320"> | <img src="docs/images/screens/38-command-center-dark.png" alt="Command Center cards and labels in the Midnight theme" width="320"> | <img src="docs/images/screens/39-command-center-refresh.png" alt="ProductFlow logo loader during workspace refresh" width="320"> |

| WorkForce overview · Midnight | Task detail · Midnight | Create task · Midnight | Task form footer · Midnight | Daily standup · Midnight |
| --- | --- | --- | --- | --- |
| <img src="docs/images/screens/40-workforce-dark-overview.png" alt="WorkForce overview with readable metric cards in Midnight theme" width="200"> | <img src="docs/images/screens/41-workforce-dark-task-detail.png" alt="Task details with readable metadata and comment controls in Midnight theme" width="200"> | <img src="docs/images/screens/42-workforce-dark-create-task.png" alt="Scrollable create-task form with readable fields in Midnight theme" width="200"> | <img src="docs/images/screens/44-workforce-dark-create-task-footer.png" alt="Create-task evidence and submit controls after scrolling in Midnight theme" width="200"> | <img src="docs/images/screens/43-workforce-dark-daily-standup.png" alt="Daily standup fields and team updates in Midnight theme" width="200"> |

| Dialog feedback above modal | Mobile task form actions |
| --- | --- |
| <img src="docs/images/screens/45-workforce-dark-dialog-feedback.png" alt="High contrast success toast displayed above the task dialog in Midnight theme" width="320"> | <img src="docs/images/screens/46-workforce-mobile-create-task-footer.png" alt="Create-task actions visible on a mobile viewport after scrolling the form" width="320"> |

| My Work to-dos | My Work rich note editor | My Work overview |
| --- | --- | --- |
| <img src="docs/images/screens/36-my-work-todos.png" alt="Private My Work to-do with priority, due date, progress note and image evidence" width="320"> | <img src="docs/images/screens/37-my-work-note-editor.png" alt="My Work rich note editor with formatting, lists, tables, links, image, and file controls" width="320"> | <img src="docs/images/screens/35-my-work-overview.png" alt="My Work overview with retained personal tasks, notes, and team delivery work" width="320"> |

| Tablet header |
| --- |
| <img src="docs/images/screens/26-tablet-header.png" alt="Tablet header with workspace selector on its own row without overlapping navigation or actions" width="480"> |

| Lifecycle form |
| --- |
| <img src="docs/images/screens/27-billing-form.png" alt="Billing validation form with aligned fields and spaced save action" width="480"> |

| Overview editor | Lifecycle status menu | New request form | Priority menu |
| --- | --- | --- | --- |
| <img src="docs/images/screens/22-overview-editor.png" alt="Overview editor with icon-based priority and status controls" width="240"> | <img src="docs/images/screens/23-lifecycle-status-options.png" alt="Modern lifecycle status options with related icons" width="240"> | <img src="docs/images/screens/24-new-request-form.png" alt="New delivery request form with workspace project selector" width="240"> | <img src="docs/images/screens/25-priority-options.png" alt="Priority options with severity icons" width="240"> |

| Add evidence | View evidence |
| --- | --- |
| <img src="docs/images/screens/30-evidence-upload.png" alt="Centered evidence upload dialog with a fixed, dimmed backdrop" width="360"> | <img src="docs/images/screens/31-evidence-preview.png" alt="Centered evidence preview with its own scroll area" width="360"> |

| Current Allure overview | Failure triage categories | k6 performance |
| --- | --- | --- |
| <img src="docs/images/automation-report-snapshots/allure-latest.png" alt="Latest branded Allure test report" width="320"> | <img src="docs/images/automation-report-snapshots/categories-latest.png" alt="Dark failure-triage dashboard with eight interactive root-cause categories" width="320"> | <img src="docs/images/automation-report-snapshots/k6-performance-latest.png" alt="Latest combined k6 performance dashboard" width="320"> |

To capture the gallery again, start the web app at `http://127.0.0.1:3100`, then run `npm run screenshots` from the repository root. The screenshot runner seeds an isolated browser with the local demo administrator and writes no browser account data to the repository. Set `TEST_USER_EMAIL` and `TEST_USER_PASSWORD` to use a separately provisioned local account.

### Employee access flow

```mermaid
flowchart LR
  S[Employee signup] --> P[Pending account]
  P --> A{Admin review}
  A -->|Approve| L[Employee login]
  A -->|Reject| X[Access denied]
  L --> F[Forgot password request]
  F --> R{Admin review}
  R -->|Approve and share code| C[Employee enters code and new password]
  R -->|Reject| X
  C --> L
```

![ProductFlow 360 login screen with signup and password recovery entry points](docs/images/login.png)

The browser prototype stores account records and recovery state locally. The administrator must share an approved recovery code with a verified employee through an appropriate channel. This workflow is suitable for demonstration and test automation, not production identity assurance.

## Architecture and data boundaries

```mermaid
flowchart TB
  subgraph Browser[Current web prototype]
    UI[Next.js UI] --> Domain[Client domain logic]
    Domain --> LS[localStorage: records, settings, accounts]
    Domain --> IDB[IndexedDB: documents and blobs]
  end
  subgraph APISide[Separate development API]
    API[NestJS REST API] --> Auth[JWT and workspace role guard]
    Auth --> Store[Local JSON store]
  end
  Tests[Playwright and Cucumber] --> UI
  Tests -. optional API checks .-> API
  UI -. future integration .-> API
```

The API provides JWT login, workspace-scoped entities, dashboard endpoints, and audit writes. The web UI currently uses browser persistence; starting the API does not make web data shared across browsers. The API's active store is `apps/api/.data/pf360.json`. Prisma and PostgreSQL packages are present for future work, but the current API reads and writes the local JSON store. RFC `.eml` intake is a user-uploaded file flow; automatic mailbox ingestion and shared server persistence still require a provisioned data service and mailbox/provider credentials.

### Repository map

| Path | Purpose |
| --- | --- |
| `apps/web/app`, `apps/web/components`, `apps/web/lib` | Next.js shell, product UI, browser-local workflows and persistence. |
| `apps/web/public/logo.svg` | ProductFlow 360 brand mark. |
| `apps/api/src` | NestJS endpoints, JWT authorization, dashboard aggregation, local store. |
| `playwright/tests/ui` | Playwright browser tests. |
| `playwright/features`, `playwright/step-definitions` | Executable Cucumber BDD scenarios and steps. |
| `playwright/src/ui/locators`, `playwright/src/ui/pages` | Screen selectors and page objects. |
| `playwright/performance` | 170 workload definitions, k6 runner script, and combined report dashboard template. |
| `playwright/scripts` | Allure, API, BDD, and k6 runners/report generation. |
| `docs/images/automation-report-snapshots` | Latest Allure overview, category triage, and k6 report screenshots. Refresh them with `npm run screenshots` after running both report suites. |
| `docs` | Product notes, implementation status, and documentation images. |

## Run locally

Requirements: Node.js 24 and npm. From the repository root:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). A fresh browser seeds the local-only demo administrator and synthetic department accounts. The Admin Board exports the account list to the ignored `PF360-demo-accounts.txt` file, including short department-based `.example` emails and active status. Demo credentials are shared only by these fictional local accounts; they must never be used for production identity management. Credentials stay in that browser and are not shared across devices.

### Local Product Copilot

The Product Copilot can connect to a local Ollama installation. By default it checks `http://127.0.0.1:11434` and uses `lfm3-omni:latest`; set `OLLAMA_BASE_URL` and `OLLAMA_MODEL` to select another local endpoint or installed model. Start Ollama and pull the selected model before using chat, document extraction, image context, or voice transcription. The default local setup needs no hosted AI API key. Availability depends on the local machine and installed Ollama models.

To run the separate development API, copy `.env.example` to `.env`, then provision a user and start the service:

```bash
cp .env.example .env
npm run migrate --workspace apps/api
npm run provision:user --workspace apps/api -- admin@example.com "PF360 Admin" "use-a-strong-password" "PTCL QA Workspace" "Super Admin"
npm run api:dev
```

`GET /health` reports API and local-store health. Authenticated endpoints include `POST /auth/login`, workspace-scoped `/api/:type` records, and `/dashboard/*` statistics. API data is separate from browser-local UI data.

## Quality and reports

```mermaid
flowchart LR
  UI[314 UI cases] --> Allure[Branded 685-case Allure report]
  API[120 API cases] --> Allure
  DB[100 database cases] --> Allure
  BDD[151 BDD cases] --> Allure
  Allure --> K6[170 k6 workloads]
  K6 --> Combined[Combined 855-case performance dashboard]
  K6 --> Native[Native Grafana k6 HTML report]
```

### Current report results

Generate Allure and k6 reports from the current suite using the commands below. The latest verified run completed all 685 functional cases and all 170 k6 workloads successfully. Screenshots under `docs/images/automation-report-snapshots` were refreshed after that run.

### What the 685 functional cases cover

| Allure section | Count | Coverage |
| --- | ---: | --- |
| **UI Automation** | **314** | Chromium UI navigation and interaction coverage, including 40 new cases across lifecycle boards, test management, RTM, Workspace tools, and settings. Existing form, status, search, responsive layout, and workflow checks remain included. |
| **APIs Automation** | **120** | API health/readiness; login input validation and credential cases; success/token contracts; missing, malformed, or invalid authorization; protected resource checks; entity create/read workflows; and dashboard endpoint access. The runner creates an isolated temporary API store and test account for the API suite. |
| **Database Validation** | **100** | Persisted writes, workspace-scoped reads, updates, audit rows, rejected invalid writes, workspace isolation, store integrity, and user/workspace membership checks. Includes 20 added UPDATE audit cases that verify before/after snapshots for each entity. These exercise the API's isolated local JSON store; they are not live PostgreSQL tests. Each case includes request and persisted-row evidence. |
| **BDD Cases** | **151** | Gherkin workflows cover delivery board navigation, form acceptance, priorities, search/filter controls, negative searches, and draft cancellation across ProductFlow modules. Thirty-one new tagged scenarios extend acceptance coverage. |
| **Total** | **685** | One branded Allure report with UI Automation, APIs Automation, Database Validation, and BDD Cases suites. |

The UI automation includes 40 added cases covering five delivery modules, test management, RTM, Workspace tools, and settings, alongside navigation smoke, form regression, and negative unmatched-search coverage. UI tests use `@smoke`, `@regression`, `@uat`, `@e2e`, and `@negative` tags. Allure records test steps and failure screenshots for UI and BDD runs, plus request/response and persisted-row evidence for API and database checks.

### What the 170 k6 workloads cover

The k6 suite targets the local ProductFlow 360 workspace page, the JavaScript bundle discovered from that page, and the ProductFlow logo asset. It contains 150 baseline workloads plus 20 added response-stability and delivery-resource checks, for 170 uniquely named workloads total. The latest run passed 170/170 workloads and 6,800/6,800 response checks (p95 3.46 ms):

| Dimension | Breakdown |
| --- | --- |
| Workload focuses | Smoke: cold and warm response, content type; Regression: repeated navigation, body integrity, latency budget; Capacity baseline: one-VU baseline, steady request handling, availability; Resilience: short-interval availability. |
| Request profiles | Standard request, browser Accept headers, no-cache headers, English locale header, and cache-bypass query. |
| Targets | Workspace HTML (`/`), its discovered JavaScript bundle, and `/logo.svg`. |
| Default execution | 10 requests per case, one virtual user by default; total requests vary with configured workload repeats. |
| Checks | HTTP 200, expected response content type, non-empty response body, and per-route latency budget. k6 thresholds also check failed-request rate, overall p95 latency, and check pass rate. |

The default profile is a low-load local baseline, not a production capacity claim. Configure it with `PF360_K6_REPEATS`, `PF360_K6_VUS`, `PF360_K6_MAX_DURATION`, `PF360_PERF_BASE_URL`, and `K6_BIN` as needed. The combined dashboard provides latency comparisons, workload search and details, six visual modes, and CSV/JSON/raw-metric downloads. The native export is generated by k6's [web dashboard output](https://grafana.com/docs/k6/latest/results-output/web-dashboard/).

The latest functional and k6 pass totals are recorded from the current generated reports below. Performance timing is a local baseline and varies with the host and app build.

### Generate the reports

Install the browser and Grafana k6 (for example `brew install k6` on macOS). Start the web app on port 3100 in one terminal:

```bash
npx playwright install chromium
npm run dev --workspace apps/web -- --hostname 127.0.0.1 --port 3100
```

Then generate both report sets from the repository root, in order:

```bash
npm run test:allure
npm run test:k6
```

The Allure runner generates 685 functional results. The k6 runner consumes that Allure data and creates its 170 workload results and native HTML export. **Run k6 after Allure:** Allure report generation cleans the output folder and can remove existing performance files. To refresh only the report from current Allure results, use `npm run report:allure`, then run `npm run test:k6` again to restore the combined performance files.

Open the reports in Chrome:

| Report | URL |
| --- | --- |
| Branded Allure report | <http://127.0.0.1:3100/reports/allure/index.html> |
| Combined performance dashboard | <http://127.0.0.1:3100/reports/allure/performance/index.html> |
| Native k6 HTML report | <http://127.0.0.1:3100/reports/allure/performance/native-k6-report.html> |

Generated reports live under `playwright/reports/allure` and are ignored by Git; the committed README screenshots above are static snapshots of the latest saved run. See the [detailed automation guide](playwright/README.md) and [automation architecture](playwright/docs/AUTOMATION_ARCHITECTURE.md) for suite structure and configuration.

## Current limits and next steps

Browser storage is device-local and clearing site data removes local records. Workspace selection filters browser records but is not a server-side access boundary. Project invitations are stored in the Next.js app server's local `.data/project-invitations.json` file; invite links expire after seven days and the invited account email must match to respond. The app creates a `mailto:` draft and copyable link, but the sender must send the email. On acceptance, project and workspace metadata are added to the recipient browser; project requests, documents, and other records are not synchronized between browsers. This local JSON invitation store is not shared across server instances or suitable for production durability. Authentication and password recovery are also not server-backed, so the current email check is demo-level identity matching, not production authorization. Production work includes connecting the UI to the API, managed database and file storage, organization identity, server-side access enforcement, shared invitations and email delivery, backups, monitoring, and real billing integrations. The [implementation plan](docs/IMPLEMENTATION-PLAN.md) distinguishes current behavior from the target architecture.

## Further reading

- [Product description](docs/PRODUCT-DESCRIPTION.md)
- [Implementation plan](docs/IMPLEMENTATION-PLAN.md)
- [Automation architecture](playwright/docs/AUTOMATION_ARCHITECTURE.md)
