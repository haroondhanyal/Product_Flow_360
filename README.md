# ProductFlow 360

<p align="center"><img src="apps/web/public/logo.svg" alt="ProductFlow 360 logo" width="112" /></p>

<p align="center"><strong>One workspace for product delivery, quality, evidence, and release decisions.</strong></p>

ProductFlow 360 is a PTCL delivery workspace for connecting projects, change requests, requirements, RTMs, test cases, defects, billing validation, revenue assurance, and releases. The web experience still uses browser-local data and is **not yet connected to the NestJS API**. The API now has a Prisma/PostgreSQL persistence path when `DATABASE_URL` is configured; it falls back to a local JSON file only in local development. No public SaaS deployment is configured.

## Product screenshots

Current screenshots were captured from the local production build in Chromium on 27 December 2026. They document the current workspace UI, including delivery workflows, backlog refinement, rich text fields and WorkForce history filtering.

### Delivery Board

| Delivery Board | Issue detail and traceability |
| --- | --- |
| <img src="docs/images/screens/49-delivery-board.png" alt="ProductFlow Delivery Board with workflow columns, filters and delivery signals" width="560"><br>Plan workspace work in a Jira-familiar ProductFlow board, backlog, list or sprint view. | <img src="docs/images/screens/50-delivery-issue-detail.png" alt="ProductFlow issue detail with linked RFC, requirement, test, defect, image evidence, comments and activity" width="560"><br>Open an issue without losing board context; inspect its RFC, requirement, test and defect links, blockers, image evidence, discussion and audit trail. |
| <img src="docs/images/screens/53-delivery-story-form.png" alt="Delivery Board story form with persona, goal and benefit fields" width="560"><br>Story creation uses persona, user goal and customer benefit fields. | <img src="docs/images/screens/54-delivery-bug-form.png" alt="Delivery Board bug form with reproduction steps and expected and actual result fields" width="560"><br>Bug / Issue creation captures reproduction steps and expected/actual results before linking to Defects. |
| <img src="docs/images/screens/62-delivery-backlog-refinement.png" alt="Delivery Board backlog refinement with readiness counts, quality signals, scoring and sprint preparation" width="560"><br>Backlog refinement scores customer impact, urgency and effort, highlights readiness gaps, and helps prepare ready items for sprint planning. | |
Delivery Board lives in the main sidebar. Select **Add new** and choose an icon-marked work item: Bug / Issue, Epic, Story, Task or Sub-task. The form updates immediately for the selected type. Stories include persona, user goal, benefit and acceptance criteria; Epics capture outcome and success metric; Tasks and Sub-tasks include team/department and checklist; Bug / Issue captures reproduction steps, expected and actual results, environment and found version, and creates or links the canonical Defects record. Assignee choices use approved people from the local directory; selecting a project narrows the choices to that project’s members. Sprint choices distinguish active and planned sprints and show their date range. All types support issue detail comments, file and image evidence, linked records and activity history. Type details are saved with the board record and remain editable in the issue drawer. Priority choices and workflow statuses show an icon for each value; the selected value updates its icon. Each form field also has a matching icon. The Backlog view includes refinement ratings for customer impact, urgency and effort on a 1–5 scale. Its score uses `impact × urgency × 4 ÷ effort` (maximum 100), includes the calculation, and never changes the existing priority. Readiness checks cover description, acceptance criteria, estimate, owner, dependency links and story/epic traceability. The backlog surfaces missing information, items not updated for 30 days and exact-title duplicate suggestions; these signals can be dismissed and restored per item. Ready items can be confirmed and assigned to an active or planned sprint. Readiness filters and sorting can be saved with a view. Refinement data is stored with each board issue and remains workspace-local. Items are stored under a versioned, workspace-specific `pf360-delivery-board-v1:<workspace>` localStorage key. Existing RFC, project, requirement, test, defect, UAT and release records remain in their current stores and are linked by ID; the board does not copy their records. Canonical Defects records automatically appear as Bug / Issue cards. Their status and core fields stay synced with Defects, while sprint planning, discussion, image evidence and attachments are stored as Delivery Board metadata. Bug / Issue status moves pass through the Defects workflow and retain its retest and closure checks. Other status moves and comments are audited, transitions are constrained, columns can be reordered, and completion is held while linked tests, defects or blocking dependencies remain unresolved. Attachments are stored locally with the item (up to 5 MB per file, subject to browser storage quota). This is a browser-local workflow: it does not sync with Jira or share board changes across browsers or devices. The separate development API is not this app's shared persistence layer.

The **Defects** module accepts `.csv`, legacy `.xls` and `.xlsx` files. Use the **10 required columns** `ID, RFC, Title, Type, Status, Priority, Owner, Description, Expected, Actual`; RFC may be blank for standalone defects. Upload opens a review grid where rows and values can be edited, imported rows deleted, and custom columns added or removed. Saving updates an existing defect with the same ID in the active workspace or adds a new canonical defect. Those records then appear on Delivery Board as Bug / Issue cards with synchronized status. **Download CSV** and **Download Excel** export all defects in the active workspace, including custom columns. Parsing supports the first worksheet and imports up to 500 rows per file. Imported data remains in the app's browser-local workspace store; no server or external Jira sync is implied.

The **Project RTM** module accepts multiple `.csv`, `.xls` and `.xlsx` workbooks at once. CSV files are read directly; Excel workbooks import every non-empty worksheet, including sheets whose headings are preceded by title/notes rows. Sheets with numeric prefixes are presented from `01` upwards, and summary sheets open after the main RTM sheets. Every source column, including columns mapped to standard RTM fields, appears first in the table with its source heading and cell content retained; long cell editors expand to show their full text. ProductFlow fields are shown by default for imported workbooks and can be hidden or revealed with the field toggle. Imported rows include stage and trace-status selectors with icons. Older imported multi-sheet RTMs are migrated on load so their saved workbook fields appear first as well. Users can add or remove custom fields and add or delete RTM rows. **View full text** opens an editable view of the row’s populated source fields; an `Images` / `Screenshot` source field keeps its text editable and adds an **Add screenshot** action to attach image evidence. Scrollbars in the workbook table and detail view are visually hidden while scrolling remains available. Embedded `.xlsx` pictures are attached as evidence to the row where they are anchored. **Export CSV**, **Export Excel** and **Print / Save PDF** include the current standard and custom fields and row values. Workbook and evidence data are saved in browser-local storage; PDF export opens the browser print dialog for Save as PDF. The module does not require users to reshape a workbook into a template.

Test Management accepts multiple `.csv`, legacy `.xls` and `.xlsx` files in one upload through **Import Excel / CSV**; no template export is required. It reads every worksheet and detects the column header row when report titles or notes precede it. **View custom test cases** provides separate Workbook and Sheet selectors with case counts, retaining every original column and value. Custom workbook columns use readable widths in a horizontally scrollable table, with the test case pinned at the left so wide sheets stay usable without stretching the page. Uploading several workbooks keeps each workbook’s cases and sheets available for selection; sheets sort by their numeric prefixes and test cases sort by TC Number ascending. CSV and Excel imports are supported alongside XLS/XLSX. **Export CSV** and **Export Excel** include imported source columns, values, workbook/sheet names, and ProductFlow status/owner/RFC fields; Excel keeps each imported sheet separate. **Print / Save PDF** opens a print-ready case report that can be saved as PDF from the browser print dialog. The case table also adds editable Linked RFC, Status, Owner and Actual Result fields; open View or Edit to inspect and update all spreadsheet fields. Imported test case fields use the rich text toolbar (bold, italic, underline, bullets, alignment, font size). An Images column is available for every imported sheet, previews its attachments, and supports up to 10 images per case. Common headings such as `Test Case Title` / `Summary`, `RFC ID` / `Linked RFC`, `Test Steps`, `Expected Outcome` and `Assigned To` are mapped into native test fields. Existing test case IDs in the active workspace update their record while preserving run history; other rows create new test cases. Rows with an RFC value link to a matching existing RFC; otherwise select an RFC in the custom case view. Imports allow up to 500 test cases across the workbook and report rows that were skipped.

Delivery Board checks: run `npm run test:unit:delivery` for store parsing, compatibility and data preservation, and `BASE_URL=http://localhost:3000 npx playwright test playwright/tests/ui/delivery-board.spec.ts --project=chromium` for the isolated UI regression flows (type forms, canonical Bug / Issue status sync, comments and attachments, saved views, sprint planning, mobile overflow, CSV/XLS/XLSX import and CSV/XLSX export).

### Workspace and product portfolio

| Command Center | Products |
| --- | --- |
| <img src="docs/images/screens/01-command-center.png" alt="ProductFlow Command Center portfolio overview" width="440"><br>Portfolio metrics, active delivery, saved RTMs, alerts and recent workspace activity. | <img src="docs/images/screens/02-products.png" alt="ProductFlow product portfolio" width="440"><br>Browse the products in the selected workspace and open their related requests. |

| Product Strategy | Project plan |
| --- | --- |
| <img src="docs/images/screens/47-product-strategy.png" alt="Product Strategy with customer evidence, opportunity planning, roadmap, decisions and outcome reviews" width="440"><br>Move from customer signals into reviewable opportunity briefs, capacity scenarios and measured release outcomes. Existing idea scoring, gates, RFC links and portfolio controls remain available. | <img src="docs/images/screens/46-project-plan-milestones.png" alt="Project delivery plan with milestones and status controls" width="440"><br>Set project baselines, milestones and dependencies; review linked delivery health and prevent dependency cycles. |

### Change requests and delivery quality

| Change requests | Requirements |
| --- | --- |
| <img src="docs/images/screens/03-change-requests.png" alt="Change requests board" width="440"><br>Create and review RFCs, assess impact and risk, attach evidence, import email drafts, save filters and follow approvals. | <img src="docs/images/screens/04-requirements.png" alt="Requirements lifecycle board" width="440"><br>Capture and assign requirements, connect them to RFCs and trace them through validation. |

| Test management | RTM |
| --- | --- |
| <img src="docs/images/screens/05-test-management.png" alt="Test management module" width="440"><br>Define linked SIT, QA and UAT cases, record execution outcomes, retest and attach evidence. | <img src="docs/images/screens/07-rtm.png" alt="Requirements traceability matrix" width="440"><br>Build or import traceability matrices that link requirements with test cases, stages, owners and results. |

Rich text editing, screenshot evidence, distinct status icons and formatted change-request impact fields: [Test Management editor](docs/images/screens/55-test-case-rich-editor.png) · [RTM source-row editor](docs/images/screens/56-rtm-rich-editor.png) · [RTM status menu](docs/images/screens/57-rtm-status-icons.png) · [Change-request impact editors](docs/images/screens/61-change-request-impact-formatting.png).

| Defects | UAT approvals |
| --- | --- |
| <img src="docs/images/screens/06-defects.png" alt="Defect management module" width="440"><br>Report, prioritize, assign and track defects alongside their related RFC, requirements and test evidence. | <img src="docs/images/screens/08-uat-approvals.png" alt="User acceptance approval workflow" width="440"><br>Review delivery evidence and record UAT approval decisions against the release flow. |

### Operations, finance and releases

| Telecom configuration | Billing validation |
| --- | --- |
| <img src="docs/images/screens/09-telecom-configuration.png" alt="Telecom configuration validation module" width="440"><br>Track configuration checks and validation work for telecom delivery requests. | <img src="docs/images/screens/10-billing-validation.png" alt="Billing validation module" width="440"><br>Reconcile expected and actual charges, apply tolerances, import batches and track exceptions. |

| Revenue assurance | Releases |
| --- | --- |
| <img src="docs/images/screens/11-revenue-assurance.png" alt="Revenue assurance and recovery module" width="440"><br>Track suspected leakage, account references, recovery actions and amounts against delivery work. | <img src="docs/images/screens/12-releases.png" alt="Release module with the readiness scorecard" width="440"><br>Plan release rollout and rollback; open a release with **View** to see its readiness scorecard and blockers. |

#### Release Readiness Scorecard

In **Releases**, choose **View** on a release row. The scorecard appears below the rollout plan, with the readiness percentage, ten gate results, blocker reasons, linked evidence and shortcuts to the module where each blocker can be resolved.

The release scorecard is part of the release details view; the current module screenshot is [Releases](docs/images/screens/12-releases.png).

### Teams and collaboration

| WorkForce overview | WorkForce task board |
| --- | --- |
| <img src="docs/images/screens/32-workforce-overview.png" alt="WorkForce 360 team and delivery overview" width="440"><br>See team workload, deadlines, delivery progress and assignments; open matching tasks from workspace metrics. | <img src="docs/images/screens/33-workforce-task-board.png" alt="WorkForce 360 task board" width="440"><br>Move shared team tasks through seven delivery states with owners, priorities, dates and task types. |

| WorkForce task details | Timesheets |
| --- | --- |
| <img src="docs/images/screens/34-workforce-task-detail.png" alt="WorkForce task details with evidence and activity" width="440"><br>Review task discussion, attachments, history and work logs; assign multiple team members. | <img src="docs/images/screens/45-workforce-timesheets.png" alt="WorkForce delivery timesheets" width="440"><br>Filter delivery time by team member and period, review hours and export timesheet data. |

WorkForce history has a direct date-range filter: [History date selection](docs/images/screens/60-workforce-history-date-range.png).

| My Work overview | Personal work and notes |
| --- | --- |
| <img src="docs/images/screens/35-my-work-overview.png" alt="My Work tasks and personal notes overview" width="440"><br>Bring assigned RFCs, tests, team tasks and personal work into one role-aware workspace. | <img src="docs/images/screens/36-my-work-todos.png" alt="My Work private to-dos with progress and evidence" width="440"><br>Manage private to-dos with priority, due dates, notes, comments and attachments. |

| Rich notes | Project team invitation |
| --- | --- |
| <img src="docs/images/screens/37-my-work-note-editor.png" alt="My Work rich note editor" width="440"><br>Write private formatted notes with headings, tables, links and file or image attachments. | <img src="docs/images/screens/20-project-invitation.png" alt="Project team invitation flow" width="440"><br>Invite a colleague by email or review a shareable acceptance link with invitation status. |

### Reports, workspace tools and administration

| Reports module | Allure Overview |
| --- | --- |
| <img src="docs/images/screens/13-reports.png" alt="ProductFlow reports and evidence module" width="440"><br>Open automation reports and review uploaded delivery data. | <img src="docs/images/automation-report-snapshots/allure-latest.png" alt="Allure Overview of UI, API, database, BDD, module, package, evidence and performance results" width="440"><br>Compare the latest run with a local baseline; review suite health, failure changes, module coverage, evidence, activity and k6 results. |

| Unified Allure · Categories | Workspace tools |
| --- | --- |
| <img src="docs/images/automation-report-snapshots/categories-latest.png" alt="Unified Allure Categories and root-cause triage" width="440"><br>Keep the same eight root-cause categories and inspect failed, broken and skipped test evidence. | <img src="docs/images/screens/14-workspace-tools.png" alt="Workspace tools and lifecycle shortcuts" width="440"><br>Open connected project, QA, finance and delivery workflows and manage workspace-level tools. |

| Unified Allure · Performance | Native k6 report |
| --- | --- |
| <img src="docs/images/automation-report-snapshots/k6-performance-latest.png" alt="Unified Allure Performance with functional and k6 results" width="440"><br>Review workload health and response-time summaries alongside functional results. | <img src="docs/images/automation-report-snapshots/native-k6-latest.png" alt="Native Grafana k6 performance report" width="440"><br>Inspect the native request, latency and threshold view for the latest local load run. |

| Settings | Admin Board |
| --- | --- |
| <img src="docs/images/screens/15-settings.png" alt="ProductFlow appearance and workspace settings" width="440"><br>Choose workspace themes, primary-action colors and personal preferences. | <img src="docs/images/screens/16-admin-board.png" alt="ProductFlow administrator review board" width="440"><br>Review employee signup requests, role and department access, and account recovery requests. |

| AI Assistant | Help and resources |
| --- | --- |
| <img src="docs/images/screens/21-ai-assistant.png" alt="ProductFlow local AI assistant" width="440"><br>Ask product or support questions with workspace context, documents, image input and voice notes. | <img src="docs/images/screens/17-help-resources.png" alt="ProductFlow help and resources" width="440"><br>Find workflow guidance and shortcuts to the delivery workspace modules. |

### Employee access

| Login | Employee signup | Password recovery |
| --- | --- | --- |
| <img src="docs/images/screens/00-login.png" alt="ProductFlow account login" width="300"><br>Sign into the browser-local workspace. | <img src="docs/images/screens/00-sign-up.png" alt="Employee signup request form" width="300"><br>Submit an employee account for administrator review. | <img src="docs/images/screens/00-password-recovery.png" alt="Employee password recovery request" width="300"><br>Request an administrator-reviewed account recovery. |

### Responsive screens

| Mobile overview | Mobile navigation | Mobile change requests | Mobile AI Assistant |
| --- | --- | --- | --- |
| <img src="docs/images/screens/18-mobile-overview.png" alt="ProductFlow overview on mobile" width="240"><br>Portfolio at phone width. | <img src="docs/images/screens/19-mobile-navigation.png" alt="ProductFlow mobile navigation" width="240"><br>Compact workspace navigation. | <img src="docs/images/screens/28-mobile-change-requests.png" alt="Change request board on mobile" width="240"><br>Readable request cards and actions. | <img src="docs/images/screens/40-mobile-ai-assistant.png" alt="AI assistant on mobile" width="240"><br>Responsive assistant controls. |

## At a glance

| Area | What is available now |
| --- | --- |
| Delivery | Workspace-scoped projects, RFCs, requirements, RTMs, tests, defects, approvals, billing, revenue assurance, releases, reports, and evidence. |
| Product strategy | Workspace-local customer signal inbox with source, segment and sentiment; optional local Ollama opportunity briefs grounded in selected signals and editable before creation; value/effort/risk/fit scoring; capacity-based roadmap scenarios; explicit human decision log with rationale; month-based roadmap lanes, linked RFC creation, per-idea Ready/Done gates, dependency impact and cycle prevention, engineering references, release rollout progress, target-versus-actual release review with explicit at-least/at-most metric direction, and portfolio snapshot charts. AI requires the configured local Ollama model; signals and strategy records remain in browser storage. |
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
| Automation | **699 functional cases** in the current suite: 326 UI, 122 API, 100 database persistence, and 151 BDD. |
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
| Product Strategy | Start in the strategy workbench: record customer signals, select evidence for an optional local AI brief, review/edit the brief, and create an opportunity. Create named roadmap scenarios with a capacity budget to see effort utilization and over-capacity states. Save human review decisions and rationale; capture actual release metrics and outcome learning. Then continue with the detailed portfolio controls: prioritize ideas by value/effort/risk/fit, use month-based roadmap lanes, create or link RFCs, complete per-idea Ready/Done checks, inspect dependencies and cycle prevention, add engineering references, plan release rollout/rollback, and record manual portfolio snapshots. |
| Delivery Board | Open from the main sidebar. Switch between Board, Backlog, List and Sprint views; create Epics, Stories, Tasks, Bugs and Sub-tasks; filter and save views, plan, start, close or reopen sprints, carry incomplete work forward, and open an issue detail drawer. Link canonical RFC, project, requirement, test and defect records by ID; canonical Defects records also appear as Bug cards with Defects status synchronized through valid workflow transitions. Use module shortcuts for UAT and release work. Status changes are workspace-local and audited, with completion checks for linked tests, defects and blockers. This is a native ProductFlow workflow with no Jira account sync. |
| Change requests | Create and manage RFCs with product, department, segment, delivery project, status, owner, priority, due date, impact/risk/cost/effort assessment, documents, and linked delivery work. Import `.eml` files into drafts, save named filters, and open an RFC to review or download its attached files. New RFCs use owner review followed by workspace approval in My Work. |
| My Work | Assigned and created WorkForce tasks, private to-dos and rich notes, review inbox, local approval audit, and RFC requirement/test coverage gaps. |
| WorkForce 360 | Team delivery hub with clickable workspace metrics, workload by team, upcoming deadlines, delivery progress, a seven-status task board, calendar, daily planner, standups, team management, workload reports, notifications, and task settings. Tasks support multiple assignees, icon-based team/type/priority/status indicators, evidence, threaded discussion, comment edit/delete, independent comment/activity visibility, deletion history, restore, and export. |
| Project teams | Invite a directory colleague or email address, copy a unique URL or review/send the email draft, then accept or decline from the invited account. |
| Requirements and RTM | Capture requirements, create or import matrices, and connect requirements to test coverage. Test cases can link to an individual requirement. RTM imports multiple `.csv`, `.xls`, and `.xlsx` files and creates an editable matrix for every non-empty worksheet. Standard RFC, status, requirement, owner and evidence headings map to RTM fields; other source columns remain custom fields. Manually added fields save on every row and appear in **Export CSV**, **Export Excel**, and **Print / Save PDF**. Quoted CSV values and multi-line cells are supported. Data stays in this browser’s RTM store. |
| Test Management and Defects | Define cases, execute or retest, record outcomes, view or download evidence, and triage issues. Import test cases directly from CSV, XLS or XLSX spreadsheets; common header variations map to test fields and RFC links. Global search can open a matching case or lifecycle record in its existing module. |
| UAT, billing, revenue, and releases | Review approval and validation records, then check release readiness. |
| AI Assistant | Ask the local Product Copilot about delivery work, attach supported files, record voice notes, or switch to customer-support mode. Voice input defaults to English (Pakistan), with English (US) and Hindi choices. |
| Admin Board | Review employee signups, roles, departments, and employee password reset requests. |

### WorkForce 360 and My Work details

**WorkForce 360** connects team assignments to a shared delivery flow. The Overview shows workspace totals, team workload bars, upcoming deadlines and completion progress; selecting a metric or team opens matching work. The Task Board has lanes for Assigned, Accepted, In Progress, On Hold, Pending Review, Changes Requested and Completed. Task cards and details show status, type, priority, due date, team and assignees with consistent Lucide icons. A task can be assigned to multiple active employees. Evidence supports up to seven files at 50 MB each, including common image, PDF, Office and text formats; browser/device storage limits still apply.

Task details include discussion with commenter identity and timestamps, attachments, and separate **View/Hide comments** and **Show/Hide activity** controls. Deleting a comment leaves an actor/timestamp entry in task activity. Daily Planner, calendar, team standups (yesterday/today/blockers and linked tasks), team management, workload views, performance reports, notification controls and default-priority settings are available from the same module.

**My Work** combines assigned WorkForce tasks with private personal to-dos and private notes. To-dos support status, priority, due date, details, progress notes, comments and file/image attachments; a personal to-do can be sent as a WorkForce task with its context and updates. History and Trash views support recovery, and personal history can be filtered across a two- or three-year window. Rich notes support text styles, fonts, font sizes, colors, alignment, headings, lists, tables, links, images and file attachments. Notes and personal items are saved in this browser; clearing browser storage can remove local data.

### Phase 2: Advanced Operations, QA & Analytics

Project overviews combine baseline and milestone planning with a timeline of linked RFCs, delivery health indicators, test pass rate, overdue work, open defects and clickable links to related requirements, tests and defects. Existing test, defect, UAT and release workflows now feed those project-level signals and release readiness gates.

Each release now has a 10-gate readiness scorecard with a percentage, go/no-go state, linked evidence references and specific blocker reasons. It checks approved requirements and Zero Hour, linked SIT/QA/UAT results, critical/high defects, business UAT approval, billing and revenue controls, approved telecom configuration, rollout and rollback plans, target date and attached release evidence. Blockers link directly to the module that owns the work. Lower-priority open defects are shown as accepted risks. Moving a release to Ready, Deployed, Verified or Closed remains blocked until every required gate passes.

Billing validation supports a variance tolerance per check and CSV batch imports with preview, row-level validation and a 500-row limit. Revenue assurance records account references, suspected leakage causes, recovery states and amounts. WorkForce supports weekly/monthly recurring task series (up to 24 occurrences), task-level delivery time logs, filtered timesheets and CSV export. In-app reminders surface due dates, overdue work, reviews and comments; tasks overdue by at least three days are marked as escalations.

These Phase 2 operations use browser-local storage, so the reminders run when the app is open and data stays in the current browser. The separate NestJS API is not connected as the web app's source of truth; server-side permissions, background notifications, production billing integrations and managed persistence remain follow-on deployment work.

### Phase 3: AI, security and operational readiness

The copilot can summarize loaded project plans and milestones, WorkForce assignments, billing/revenue exceptions, test coverage, defects and release gates. Its fallback uses saved workspace data and labels results as snapshots; it does not invent historic trends. The assistant can draft analysis but does not execute approvals, releases, defect closures or financial changes. The separate NestJS API serializes local JSON writes and enforces a role/entity write matrix plus workspace checks. Manual backup and explicit-confirmation restore commands are documented in [operations](docs/OPERATIONS.md). These improvements do not connect browser storage to the API or provide SSO, managed database/object storage, off-host scheduled backups, centralized monitoring or production authorization; see the [implementation plan](docs/IMPLEMENTATION-PLAN.md).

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

To run the separate development API, copy `.env.example` to `.env`, set a private `JWT_SECRET`, then provision a local file-backed user and start the service:

```bash
cp .env.example .env
npm run provision:user --workspace apps/api -- admin@example.com "PF360 Admin" "use-a-strong-password" "PTCL QA Workspace" "Super Admin"
npm run api:dev
```

For PostgreSQL, set `DATABASE_URL` in the environment and run `npm run migrate --workspace apps/api` before starting the API. Production API startup refuses to use the JSON fallback. `GET /health` identifies the active API store. Authenticated endpoints include `POST /auth/login`, workspace-scoped `/api/:type` records, and `/dashboard/*` statistics. API data is still separate from browser-local UI data until the web modules are migrated to the API client.

## Quality and reports

```mermaid
flowchart LR
  UI[326 UI cases] --> Allure[Branded 699-case Allure report]
  API[122 API cases] --> Allure
  DB[100 database cases] --> Allure
  BDD[151 BDD cases] --> Allure
  Allure --> K6[170 k6 workloads]
  K6 --> Combined[Unified Allure report · 869 tracked cases]
  K6 --> Native[Native Grafana k6 HTML report]
```

### Current report results

The current suite contains 699 functional cases and 170 k6 workloads. Run the commands below to generate a combined report and refresh screenshots under `docs/images/automation-report-snapshots`.

### What the 699 functional cases cover

| Allure section | Count | Coverage |
| --- | ---: | --- |
| **UI Automation** | **326** | Chromium UI navigation and interaction coverage across delivery modules, test management, RTM, Workspace tools, and settings. Responsive checks cover every workspace module and key dialogs at phone and tablet widths from 320px to 1024px. |
| **APIs Automation** | **122** | API health/readiness; login input validation and credential cases; success/token contracts; missing, malformed, or invalid authorization; protected resource checks; entity create/read workflows; and dashboard endpoint access. The runner creates an isolated temporary API store and test account for the API suite. |
| **Database Validation** | **100** | Persisted writes, workspace-scoped reads, updates, audit rows, rejected invalid writes, workspace isolation, store integrity, and user/workspace membership checks. Includes 20 added UPDATE audit cases that verify before/after snapshots for each entity. These exercise the API's isolated local JSON store; they are not live PostgreSQL tests. Each case includes request and persisted-row evidence. |
| **BDD Cases** | **151** | Gherkin workflows cover delivery board navigation, form acceptance, priorities, search/filter controls, negative searches, and draft cancellation across ProductFlow modules. Thirty-one new tagged scenarios extend acceptance coverage. |
| **Total** | **699** | One branded Allure report with UI Automation, APIs Automation, Database Validation, and BDD Cases suites. |

The UI automation covers delivery modules, test management, RTM, Workspace tools, and settings, alongside navigation smoke, form regression, negative-search, and responsive layout checks. Responsive browser checks exercise 320px, 360px, 390px, 430px, 600px, 768px, 820px, and 1024px viewports. UI tests use `@smoke`, `@regression`, `@uat`, `@e2e`, `@negative`, and `@responsive` tags. Allure records test steps and failure screenshots for UI and BDD runs, plus request/response and persisted-row evidence for API and database checks.

### What the 170 k6 workloads cover

The k6 suite targets the local ProductFlow 360 workspace page, the JavaScript bundle discovered from that page, and the ProductFlow logo asset. It contains 150 baseline workloads plus 20 added response-stability and delivery-resource checks, for 170 uniquely named workloads total. The latest run passed 170/170 workloads and 6,800/6,800 response checks (p95 3.46 ms):

| Dimension | Breakdown |
| --- | --- |
| Workload focuses | Smoke: cold and warm response, content type; Regression: repeated navigation, body integrity, latency budget; Capacity baseline: one-VU baseline, steady request handling, availability; Resilience: short-interval availability. |
| Request profiles | Standard request, browser Accept headers, no-cache headers, English locale header, and cache-bypass query. |
| Targets | Workspace HTML (`/`), its discovered JavaScript bundle, and `/logo.svg`. |
| Default execution | 10 requests per case, one virtual user by default; total requests vary with configured workload repeats. |
| Checks | HTTP 200, expected response content type, non-empty response body, and per-route latency budget. k6 thresholds also check failed-request rate, overall p95 latency, and check pass rate. |

The default profile is a low-load local baseline, not a production capacity claim. Configure it with `PF360_K6_REPEATS`, `PF360_K6_VUS`, `PF360_K6_MAX_DURATION`, `PF360_PERF_BASE_URL`, and `K6_BIN` as needed. The unified Allure Performance section includes workload search, per-case assertions, latency-budget comparisons and JSON/CSV overview downloads. Raw metrics and the native k6 report remain available as generated artifacts. The native export is generated by k6's [web dashboard output](https://grafana.com/docs/k6/latest/results-output/web-dashboard/).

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

The Allure runner generates 699 functional results. The k6 runner consumes that Allure data and adds its 170 workload results to the unified Overview, then creates a native HTML export. **Run k6 after Allure:** Allure report generation cleans the output folder and can remove existing performance files. To refresh the report, use `npm run report:allure`, then rerun `npm run test:k6` to restore performance results.

Open the reports in Chrome:

| Report | URL |
| --- | --- |
| ProductFlow Allure overview | <http://127.0.0.1:3100/reports/allure/overview.html> |
| Native Allure details | <http://127.0.0.1:3100/reports/allure/index.html> |
| Unified Allure Performance section | <http://127.0.0.1:3100/reports/allure/overview.html#performance> |
| Native k6 HTML report | <http://127.0.0.1:3100/reports/allure/performance/native-k6-report.html> |

Generated reports live under `playwright/reports/allure` and are ignored by Git; the committed README screenshots above are static snapshots of the latest saved run. See the [detailed automation guide](playwright/README.md) and [automation architecture](playwright/docs/AUTOMATION_ARCHITECTURE.md) for suite structure and configuration.

## Current limits and next steps

Browser storage is device-local and clearing site data removes local records. Workspace selection filters browser records but is not a server-side access boundary. Project invitations are stored in the Next.js app server's local `.data/project-invitations.json` file; invite links expire after seven days and the invited account email must match to respond. The app creates a `mailto:` draft and copyable link, but the sender must send the email. On acceptance, project and workspace metadata are added to the recipient browser; project requests, documents, and other records are not synchronized between browsers. This local JSON invitation store is not shared across server instances or suitable for production durability. Authentication and password recovery are also not server-backed, so the current email check is demo-level identity matching, not production authorization. Production work includes connecting the UI to the API, managed database and file storage, organization identity, server-side access enforcement, shared invitations and email delivery, backups, monitoring, and real billing integrations. The [implementation plan](docs/IMPLEMENTATION-PLAN.md) distinguishes current behavior from the target architecture.

## Further reading

- [Product description](docs/PRODUCT-DESCRIPTION.md)
- [Implementation plan](docs/IMPLEMENTATION-PLAN.md)
- [Automation architecture](playwright/docs/AUTOMATION_ARCHITECTURE.md)
