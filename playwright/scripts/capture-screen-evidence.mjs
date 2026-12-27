import { chromium } from '@playwright/test';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const baseURL = process.env.BASE_URL ?? 'http://127.0.0.1:3100';
const output = resolve('docs/images/screens');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1600, height: 1100 }, deviceScaleFactor: 1, timezoneId: 'Asia/Karachi' });
const page = await context.newPage();
// Some workspace pages contain tall tables, so allow enough time for full-page captures.
const captureScreenshot = options => page.screenshot({ timeout: 120_000, ...options });
const demoEmail = process.env.TEST_USER_EMAIL ?? 'admin@ptcl.com';
const demoPassword = process.env.TEST_USER_PASSWORD ?? 'Admin@12345';
if (!process.env.TEST_USER_EMAIL && !process.env.TEST_USER_PASSWORD) {
  await page.addInitScript(async ({ email, password }) => {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
    const passwordHash = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('pf360-auth-users', JSON.stringify([{ id:'visual-capture-admin', fullName:'PF360 Administrator', employeeNo:'PTCL-ADMIN-001', designation:'Workspace Administrator', department:'Technology', email, mobile:'DEMO-ONLY', passwordHash, role:'Admin', status:'Approved', createdAt:new Date().toISOString() }]));
  }, { email: demoEmail, password: demoPassword });
}
await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: 'Sign up' }).click();
await captureScreenshot({ path: resolve(output, '00-sign-up.png'), fullPage: true, animations: 'disabled' });
await page.getByRole('button', { name: 'Login', exact: true }).click();
await page.getByRole('button', { name: 'Forgot password' }).click();
await captureScreenshot({ path: resolve(output, '00-password-recovery.png'), fullPage: true, animations: 'disabled' });
await page.getByRole('button', { name: 'Login', exact: true }).click();
// Capture the login form before entering the local demo password.
await captureScreenshot({ path: resolve(output, '00-login.png'), fullPage: true, animations: 'disabled' });
await page.locator('input[name="email"]').fill(demoEmail);
await page.locator('input[name="password"]').fill(demoPassword);
await page.getByRole('button', { name: 'Login to ProductFlow 360' }).click();
await page.getByRole('heading', { name: /A clear view/ }).waitFor();

// Capture the actual operational Command Center in its dark theme and verify
// that refreshing uses the ProductFlow brand mark as its loading indicator.
await page.getByRole('button', { name: /Command Center/ }).click();
await page.getByRole('dialog', { name: /Enterprise Delivery Command Center/ }).waitFor();
await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; localStorage.setItem('pf360-theme', 'dark'); });
await captureScreenshot({ path: resolve(output, '38-command-center-dark.png'), animations: 'disabled' });
await page.getByRole('button', { name: 'Refresh workspace' }).click();
await page.getByRole('button', { name: 'Refreshing workspace' }).waitFor();
await captureScreenshot({ path: resolve(output, '39-command-center-refresh.png'), animations: 'allow' });
await page.getByRole('button', { name: /Open Active Projects/ }).click();
await page.locator('.sidebar nav button.nav-item.selected').filter({ hasText: 'Products' }).waitFor();
await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'Overview' }).click();
await page.evaluate(() => { document.documentElement.dataset.theme = 'emerald'; localStorage.setItem('pf360-theme', 'emerald'); });

const screens = [
  ['01-command-center', 'Overview'], ['02-products', 'Products'], ['03-change-requests', 'Change requests'],
  ['04-requirements', 'Requirements'], ['05-test-management', 'Test management'], ['06-defects', 'Defects'],
  ['07-rtm', 'RTM'], ['08-uat-approvals', 'UAT approvals'], ['09-telecom-configuration', 'Telecom configuration'],
  ['10-billing-validation', 'Billing validation'], ['11-revenue-assurance', 'Revenue assurance'],
  ['12-releases', 'Releases'], ['13-reports', 'Reports'], ['14-workspace-tools', 'Workspace tools'],
  ['15-settings', 'Settings'], ['16-admin-board', 'Admin board'], ['17-help-resources', 'Help & resources'],
  ['47-product-strategy', 'Product strategy'],
];
for (const [file, name] of screens) {
  if (process.env.SCREENSHOT_ONLY && file !== process.env.SCREENSHOT_ONLY) continue;
  const item = name === 'Settings' || name === 'Help & resources'
    ? page.locator('.sidebar button.nav-item').filter({ hasText: name }).first()
    : page.locator('.sidebar nav button.nav-item').filter({ hasText: name }).first();
  await item.click();
  await page.locator('.shell .main > main').waitFor();
  if (name === 'Product strategy') {
    await page.getByLabel('Idea title').fill('Guided fiber activation');
    await page.getByLabel('Customer problem').fill('New customers need help completing activation without contacting support.');
    await page.getByLabel('Feedback / evidence').fill('Support interviews: repeated activation questions.');
    await page.locator('.strategy-form').first().getByLabel('Success metric').fill('Self-service activation');
    await page.getByLabel('Target', { exact: true }).fill('Increase by 15%');
    await page.getByLabel('Roadmap month').fill('2027-02');
    await page.getByRole('button', { name: 'Add idea' }).click();
    const idea = page.locator('.strategy-idea').first();
    await idea.locator('.idea-controls select').nth(1).selectOption({ index: 1 });
    await idea.getByRole('button', { name: 'View gates' }).click();
    for (const checkbox of await idea.locator('.idea-gates input[type="checkbox"]').all()) await checkbox.check();
    await idea.locator('.idea-controls select').first().selectOption('Prioritized');
    await page.getByLabel('RFC / idea').fill('RFC-0248');
    await page.getByLabel('Repository URL').fill('https://github.com/example/fiber-activation');
    await page.getByLabel('Pull request URL').fill('https://github.com/example/fiber-activation/pull/42');
    await page.getByRole('button', { name: 'Delivery status' }).click();
    await page.getByRole('option', { name: 'Build passed' }).click();
    await page.getByRole('button', { name: 'Add delivery link' }).click();
    await page.getByLabel('RFC / release').fill('RFC-0248');
    await page.getByLabel('Release date').fill('2027-02-15');
    await page.getByRole('button', { name: 'Rollout status' }).click();
    await page.getByRole('option', { name: 'Canary' }).click();
    await page.getByLabel('Rollout progress %').fill('25');
    await page.locator('.strategy-form').last().getByLabel('Success metric').fill('Self-service activation');
    await page.getByLabel('Target value').fill('15');
    await page.getByRole('button', { name: 'Add release plan' }).click();
    await page.getByLabel('Escaped defects for snapshot').fill('1');
    await page.getByRole('button', { name: 'Record snapshot' }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  if (name === 'Workspace tools') {
    await page.getByRole('button', { name: 'Filter audit actions' }).click();
    await page.getByRole('listbox', { name: 'Audit action filters' }).getByRole('option', { name: 'Status changes' }).click();
    await page.getByRole('button', { name: 'Filter audit actions' }).click();
    await page.getByRole('listbox', { name: 'Audit action filters' }).getByRole('option', { name: 'Status changes' }).waitFor();
  }
  if (name === 'Reports') {
    const csv='TC Number,Function,Connection Type,Order Type,Status,Owner,Duration (minutes),Expected Result,Actual Result,Remarks\n1,Package Visibility,Advance,New Sales,Passed,Sara Ali,12,Package is visible,Package is visible,Verified in portal\n2,Order Validation,Fiber,Upgrade,Failed,Zain Abbas,18,Order is accepted,Validation message shown,Review required';
    await page.getByLabel('Upload spreadsheet').setInputFiles({name:'RFC-25165_UAT_Test_Cases.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
    await page.getByText('Extracted data',{exact:true}).waitFor();
    await page.getByText('Sr. No.',{exact:true}).waitFor();
  }
  await page.waitForTimeout(450);
  await captureScreenshot({ path: resolve(output, `${file}.png`), fullPage: true, animations: 'disabled' });
  if (name === 'Test management') {
    await page.getByRole('button', { name: 'New test case', exact: true }).click();
    await page.locator('.test-case-editor').waitFor();
    await captureScreenshot({ path: resolve(output, '55-test-case-rich-editor.png'), fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.locator('.test-management .test-row-actions .test-actions-open').first().click();
    await page.getByRole('button', { name: /Add evidence/ }).last().click();
    await page.locator('.evidence-panel-backdrop').waitFor();
    await captureScreenshot({ path: resolve(output, '30-evidence-upload.png'), animations: 'disabled' });
    const evidenceImage = await readFile(resolve(output, '05-test-management.png'));
    await page.locator('input[aria-label="Upload test-case evidence"]').setInputFiles({ name: 'test-management-evidence.png', mimeType: 'image/png', buffer: evidenceImage });
    await page.locator('.evidence-view-file').waitFor();
    await page.locator('.evidence-view-file').click();
    await page.getByRole('dialog', { name: /Evidence preview/ }).waitFor();
    await captureScreenshot({ path: resolve(output, '31-evidence-preview.png'), animations: 'disabled' });
    await page.getByRole('button', { name: 'Close preview' }).click();
    await page.getByRole('button', { name: 'Close evidence popup' }).click();
    await page.getByRole('button', { name: 'Close details' }).click();
  }
  if (name === 'RTM') {
    const firstRow = page.locator('.rtm-table tbody tr').first();
    if (await firstRow.count()) {
      await firstRow.locator('button.rtm-full-text').click();
      await page.locator('.rtm-row-detail').waitFor();
      await captureScreenshot({ path: resolve(output, '56-rtm-rich-editor.png'), fullPage: true, animations: 'disabled' });
      await page.getByRole('button', { name: 'Close RTM details' }).click();
      await page.evaluate(() => window.scrollTo(0, 450));
      await firstRow.getByRole('combobox', { name: 'Trace status' }).click();
      await captureScreenshot({ path: resolve(output, '57-rtm-status-icons.png'), animations: 'disabled' });
      await page.keyboard.press('Escape');
    }
  }
  if (name === 'Overview') {
    await page.getByRole('button', { name: 'Open RTM', exact: true }).click();
    await page.getByRole('heading', { name: 'Flash Fiber Portfolio RTM', exact: true }).waitFor();
    await page.locator('.rtm-table tbody tr').first().waitFor();
    await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'Overview' }).click();
    await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'My work' }).click();
    await page.locator('.shell .main > main').waitFor();
    await page.waitForTimeout(450);
    await captureScreenshot({ path: resolve(output, '29-my-work.png'), fullPage: true, animations: 'disabled' });
    await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'Overview' }).click();
  }
  console.log(`Captured ${name}`);
}
if (process.env.SCREENSHOT_ONLY) {
  await browser.close();
  process.exit(0);
}
await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'WorkForce 360' }).click();
await page.getByRole('heading', { name: 'WorkForce 360', exact: true }).waitFor();
await captureScreenshot({ path: resolve(output, '32-workforce-overview.png'), fullPage: true, animations: 'disabled' });
await page.getByRole('tablist').getByRole('button', { name: 'Task Board', exact: true }).click();
await captureScreenshot({ path: resolve(output, '33-workforce-task-board.png'), fullPage: true, animations: 'disabled' });
await page.locator('.wf-board-task').first().click();
await page.locator('.wf-detail').waitFor();
await page.getByLabel('Hours worked').fill('1.5');
await page.getByLabel('Work note').fill('Review acceptance criteria and confirm the delivery checklist.');
await page.getByRole('button', { name: 'Add entry' }).click();
await captureScreenshot({ path: resolve(output, '34-workforce-task-detail.png'), fullPage: true, animations: 'disabled' });
await page.locator('.wf-detail .wf-close').click();
await page.getByRole('tablist').getByRole('button', { name: 'Timesheets', exact: true }).click();
await captureScreenshot({ path: resolve(output, '45-workforce-timesheets.png'), fullPage: true, animations: 'disabled' });

await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'My work' }).click();
await page.getByLabel('To-do').fill('Prepare weekly delivery review');
await page.getByLabel('Due date').last().fill('2026-12-18');
await page.getByLabel('Priority').last().selectOption('High');
await page.getByLabel('Details / notes').fill('Review milestones, open risks, owner updates and evidence before the weekly team sync.');
await page.getByRole('button', { name: 'Add task' }).click();
const sampleTodo = page.locator('.personal-todo').filter({ hasText: 'Prepare weekly delivery review' });
const todoMessages = sampleTodo.locator('.todo-message-form');
await todoMessages.getByRole('textbox', { name: 'Note text' }).fill('Collect status updates and confirm the next release checkpoint.');
await todoMessages.locator('.todo-attach input').setInputFiles({ name: 'review-checklist.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/SscAAAAAScSgAAABl0RVh0Q29tbWVudABDcmVhdGVkIHdpdGggR0lNUFeBDhcAAAAASUVORK5CYII=', 'base64') });
await todoMessages.getByRole('button', { name: 'Post note' }).click();
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(150);
await captureScreenshot({ path: resolve(output, '36-my-work-todos.png'), fullPage: true, animations: 'disabled' });
await page.getByRole('button', { name: 'New note' }).click();
await page.getByLabel('Note title').fill('Weekly delivery review');
await page.getByRole('textbox', { name: 'Note content' }).fill('Milestones, decisions and follow-ups for the delivery team.');
await page.getByRole('button', { name: 'Insert table' }).click();
await page.locator('.note-toolbar-upload[title="Attach files"] input').setInputFiles({ name: 'delivery-review.txt', mimeType: 'text/plain', buffer: Buffer.from('Weekly delivery review notes.') });
await captureScreenshot({ path: resolve(output, '37-my-work-note-editor.png'), fullPage: true, animations: 'disabled' });
await page.getByRole('button', { name: 'Save note' }).click();
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(150);
await captureScreenshot({ path: resolve(output, '29-my-work.png'), fullPage: true, animations: 'disabled' });
await captureScreenshot({ path: resolve(output, '35-my-work-overview.png'), fullPage: true, animations: 'disabled' });
await page.locator('.workforce-mywork-card').scrollIntoViewIfNeeded();
await page.locator('.workforce-mywork-card .personal-work-filters button').filter({ hasText: /^History$/ }).click();
await page.locator('.workforce-history-range input[type=date]').first().waitFor();
await page.locator('.workforce-mywork-card').screenshot({ path: resolve(output, '60-workforce-history-date-range.png'), animations: 'disabled' });

await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'Overview' }).click();
await page.setViewportSize({ width: 390, height: 844 });
await captureScreenshot({ path: resolve(output, '18-mobile-overview.png'), fullPage: true, animations: 'disabled' });
await page.locator('.mobile-toggle').click();
await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'Change requests' }).click();
await captureScreenshot({ path: resolve(output, '28-mobile-change-requests.png'), fullPage: true, animations: 'disabled' });
await page.locator('.mobile-toggle').click();
await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'Overview' }).click();
await page.locator('.mobile-toggle').click();
await captureScreenshot({ path: resolve(output, '19-mobile-navigation.png'), animations: 'disabled' });
await page.locator('.mobile-toggle').click();
await page.setViewportSize({ width: 1600, height: 1100 });
await page.setViewportSize({ width: 1024, height: 900 });
const headerRects = await page.evaluate(() => Object.fromEntries(['.breadcrumb', '.global-workspace-picker', '.header-actions'].map(selector => { const rect = document.querySelector(selector).getBoundingClientRect(); return [selector, {top:rect.top,bottom:rect.bottom,left:rect.left,right:rect.right}]; })));
const headerOverlap = await page.evaluate(() => {
  const rects = ['.breadcrumb', '.global-workspace-picker', '.header-actions'].map(selector => document.querySelector(selector).getBoundingClientRect());
  return rects.some((a, i) => rects.slice(i + 1).some(b => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top));
});
if (headerOverlap) throw new Error(`Tablet header controls overlap: ${JSON.stringify(headerRects)}`);
if (headerRects['.global-workspace-picker'].width < 220) throw new Error(`Tablet workspace selector is too narrow: ${JSON.stringify(headerRects)}`);
await captureScreenshot({ path: resolve(output, '26-tablet-header.png'), animations: 'disabled' });
await page.setViewportSize({ width: 1600, height: 1100 });
await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'Delivery Board' }).click();
await page.getByRole('heading', { name: 'Delivery Board', exact: true }).waitFor();
await page.waitForTimeout(250);
await captureScreenshot({ path: resolve(output, '49-delivery-board.png'), fullPage: true, animations: 'disabled' });
const boardCard = page.locator('.delivery-issue-card').first();
if (await boardCard.count()) { await boardCard.click(); await page.locator('.delivery-drawer').waitFor(); await page.locator('.delivery-drawer').screenshot({ path: resolve(output, '50-delivery-issue-detail.png'), animations: 'disabled' }); await page.locator('.delivery-drawer>header>button').last().click(); }
await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'Billing validation' }).click();
await page.getByRole('button', { name: /New billing check/i }).click();
await page.locator('.test-editor.feature-form').screenshot({ path: resolve(output, '27-billing-form.png'), animations: 'disabled' });
await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'Workspace tools' }).click();
await page.getByText('Project members & requests').waitFor();
const projectOverview = page.locator('.project-directory-card').first();
if (!(await projectOverview.count())) {
  await page.getByRole('button', { name: 'New project', exact: true }).click();
  await page.getByLabel('Project name').fill('Project plan screenshot');
  await page.getByLabel('Project key').fill('SCREEN46');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
}
if (await projectOverview.count()) {
  await projectOverview.getByRole('button', { name: /Open .* overview/ }).click();
  await page.getByRole('heading', { name: 'Baseline & delivery plan' }).waitFor();
  await page.getByLabel('Milestone').fill('Requirements approved');
  await page.getByLabel('Due date').last().fill('2026-12-12');
  await page.getByRole('button', { name: 'Add milestone' }).click();
  await page.mouse.move(1570, 1060);
  await captureScreenshot({ path: resolve(output, '46-project-plan-milestones.png'), animations: 'disabled' });
  const projectDialog = page.getByRole('dialog', { name: /project overview/ });
  const dialogBounds = await projectDialog.evaluate(element => ({ client: element.clientWidth, scroll: element.scrollWidth }));
  if (dialogBounds.scroll > dialogBounds.client + 1) throw new Error(`Project plan dialog overflows horizontally: ${JSON.stringify(dialogBounds)}`);
  await page.getByRole('button', { name: 'Close project overview' }).click();
}
const firstProject = page.locator('.project-collab-grid > article').first();
await firstProject.getByRole('button', { name: /View project team|Manage team/ }).click();
const colleague = page.locator('.project-invite-form select');
if (await colleague.locator('option').count() > 1) {
  await colleague.selectOption({ index: 1 });
  await captureScreenshot({ path: resolve(output, '20-project-invitation.png'), animations: 'disabled' });
}
await page.getByRole('button', { name: 'Close project team' }).click();
await page.getByRole('button', { name: 'Open PTCL AI Assistant' }).click();
await page.getByRole('dialog').waitFor();
if (await page.getByLabel('Voice input language').count()) throw new Error('The removed voice language picker is still visible.');
for (const label of ['Attach files', 'Record voice note', 'Search project files', 'Send message']) await page.locator(`.copilot-compose-actions .icon-only-control[aria-label="${label}"]`).waitFor();
await captureScreenshot({ path: resolve(output, '21-ai-assistant.png'), animations: 'disabled' });
await page.getByRole('button', { name: 'Close assistant' }).click();
await page.setViewportSize({ width: 390, height: 844 });
await page.getByRole('button', { name: 'Open PTCL AI Assistant' }).click();
await page.getByRole('dialog').waitFor();
const assistantOverflow = await page.locator('.assistant-chat-modal').evaluate(element => element.scrollWidth > element.clientWidth);
if (assistantOverflow) throw new Error('The mobile AI Assistant has horizontal overflow.');
await captureScreenshot({ path: resolve(output, '40-mobile-ai-assistant.png'), animations: 'disabled' });
await page.getByRole('button', { name: 'Close assistant' }).click();
await page.setViewportSize({ width: 1600, height: 1100 });
await page.locator('.sidebar nav button.nav-item').filter({ hasText: 'Overview' }).click();
await page.getByRole('button', { name: 'Edit overview board' }).first().click();
await captureScreenshot({ path: resolve(output, '22-overview-editor.png'), animations: 'disabled' });
await page.locator('.overview-edit-list .status-select-trigger').nth(1).click();
await captureScreenshot({ path: resolve(output, '23-lifecycle-status-options.png'), animations: 'disabled' });
await page.getByRole('button', { name: 'Close editor' }).click();
await page.getByRole('button', { name: 'New request' }).click();
await captureScreenshot({ path: resolve(output, '24-new-request-form.png'), animations: 'disabled' });
await page.locator('.request-capture-form .rfc-impact-grid').scrollIntoViewIfNeeded();
await captureScreenshot({ path: resolve(output, '61-change-request-impact-formatting.png'), animations: 'disabled' });
await page.getByRole('combobox', { name: 'Priority' }).click();
await captureScreenshot({ path: resolve(output, '25-priority-options.png'), animations: 'disabled' });
await page.goto(`${baseURL}/reports/allure/overview.html`);
await page.locator('.pagehead').waitFor();
await captureScreenshot({ path: resolve('docs/images/automation-report-snapshots/allure-latest.png'), fullPage: false, animations: 'disabled' });
console.log('Captured current Allure report overview');
await page.goto(`${baseURL}/reports/allure/overview.html#categories`);
await page.locator('#categories').waitFor();
await captureScreenshot({ path: resolve('docs/images/automation-report-snapshots/categories-latest.png'), fullPage: false, animations: 'disabled' });
console.log('Captured the unified Allure Categories section');
await page.goto(`${baseURL}/reports/allure/overview.html#performance`);
if (await page.locator('#perf-rows').isVisible().catch(() => false)) {
  await captureScreenshot({ path: resolve('docs/images/automation-report-snapshots/k6-performance-latest.png'), fullPage: false, animations: 'disabled' });
  console.log('Captured the unified Allure Performance section');
} else console.log('Skipped combined performance report: no generated k6 report is available');
await page.goto(`${baseURL}/reports/allure/performance/native-k6-report.html`);
if (await page.locator('h1').first().isVisible().catch(() => false)) {
  await captureScreenshot({ path: resolve('docs/images/automation-report-snapshots/native-k6-latest.png'), fullPage: false, animations: 'disabled' });
  console.log('Captured current native k6 report');
} else console.log('Skipped native k6 report: no generated k6 report is available');
await copyFile(resolve(output, '01-command-center.png'), resolve('docs/images/command-center.png'));
await copyFile(resolve(output, '00-login.png'), resolve('docs/images/login.png'));
await browser.close();
