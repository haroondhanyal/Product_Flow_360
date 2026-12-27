import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { SidebarComponent } from '../../src/ui/components/sidebar.component';
import * as XLSX from 'xlsx';
import { LoginPage } from '../../src/ui/pages/login.page';

async function openDeliveryBoard(page: import('@playwright/test').Page) {
  const login = new LoginPage(page);
  await login.open();
  await login.login();
  await new SidebarComponent(page).open('Delivery Board');
  await expect(page.getByRole('heading', { name: 'Delivery Board' })).toBeVisible();
}
async function chooseType(page: import('@playwright/test').Page, type: string) {
  await page.getByRole('button', { name: 'Work item' }).click();
  await page.getByRole('listbox', { name: 'Work item options' }).getByRole('option', { name: type, exact: true }).click();
}

test.describe('@ui @regression Delivery Board', () => {
  test.beforeEach(async ({ page }) => openDeliveryBoard(page));

  test('switches type-specific form fields and keeps icon menus usable', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.locator('.delivery-header').getByRole('button', { name: 'Add new' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add work item' });
    await expect(dialog.getByText('User story')).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'As a (persona)' })).toBeVisible();
    if (testInfo.project.name === 'chromium') await page.screenshot({ path: resolve(process.cwd(), 'docs/images/screens/53-delivery-story-form.png') });
    await chooseType(page, 'Epic');
    await expect(dialog.getByText('Epic outcome')).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'Success metric' })).toBeVisible();
    await chooseType(page, 'Task');
    await expect(dialog.getByText('Task planning')).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'Task checklist' })).toBeVisible();
    await chooseType(page, 'Bug / Issue');
    await expect(dialog.getByText('Bug / issue report')).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'Steps to reproduce' })).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'Expected result' })).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'Actual result' })).toBeVisible();
    if (testInfo.project.name === 'chromium') await page.screenshot({ path: resolve(process.cwd(), 'docs/images/screens/54-delivery-bug-form.png') });
    await expect(dialog.getByLabel('Assignee')).toBeVisible();
    await expect(dialog.getByLabel('Sprint')).toBeVisible();
  });

  test('creates a canonical Bug and synchronizes board status back to Defects', async ({ page }) => {
    await page.locator('.delivery-header').getByRole('button', { name: 'Add new' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add work item' });
    await chooseType(page, 'Bug / Issue');
    await dialog.getByRole('textbox', { name: 'Title' }).fill('PF360 regression bug — delivery sync');
    await dialog.getByRole('textbox', { name: 'Steps to reproduce' }).fill('1. Open Delivery Board\n2. Move defect to In Progress');
    await dialog.getByRole('textbox', { name: 'Expected result' }).fill('Defects status mirrors the board.');
    await dialog.getByRole('textbox', { name: 'Actual result' }).fill('Status remains stale.');
    await dialog.getByRole('button', { name: 'Add new' }).click();
    const drawer = page.locator('.delivery-drawer');
    await expect(drawer.getByText('Bug / Issue', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Steps to reproduce')).toBeVisible();
    await drawer.getByRole('button', { name: 'Status' }).click();
    await page.getByRole('listbox', { name: 'Status options' }).getByRole('option', { name: 'In Progress' }).click();
    await expect(page.getByRole('status')).toContainText('Defects now shows In progress');
    const canonical = await page.evaluate(() => JSON.parse(localStorage.getItem('pf360-lifecycle-v1') || '{"records":[]}').records.find((record: {title:string}) => record.title === 'PF360 regression bug — delivery sync'));
    expect(canonical.status).toBe('In progress');
    expect(canonical.expected).toBe('Defects status mirrors the board.');
    expect(canonical.actual).toBe('Status remains stale.');
    expect(canonical.description).toContain('2. Move defect to In Progress');
    const boardIssueCount = await page.evaluate(() => {
      const key = Object.keys(localStorage).find(item => item.startsWith('pf360-delivery-board-v1:'))!;
      return JSON.parse(localStorage.getItem(key)!).issues.filter((issue: {title:string}) => issue.title === 'PF360 regression bug — delivery sync').length;
    });
    expect(boardIssueCount).toBe(1);
  });

  test('persists story details, comments and file evidence in local workspace data', async ({ page }) => {
    await page.locator('.delivery-header').getByRole('button', { name: 'Add new' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add work item' });
    await dialog.getByRole('textbox', { name: 'Title' }).fill('PF360 regression story — evidence');
    await dialog.getByRole('textbox', { name: 'As a (persona)' }).fill('workspace manager');
    await dialog.getByRole('textbox', { name: 'I want to' }).fill('review delivery progress');
    await dialog.getByRole('textbox', { name: 'So that' }).fill('I can resolve blockers early');
    await dialog.getByRole('button', { name: 'Add new' }).click();
    const drawer = page.locator('.delivery-drawer');
    await drawer.getByRole('textbox', { name: 'Issue comment' }).fill('Regression note from Playwright');
    await drawer.getByRole('button', { name: 'Comment' }).click();
    await drawer.getByLabel('Add issue attachment').setInputFiles({ name: 'delivery-evidence.txt', mimeType: 'text/plain', buffer: Buffer.from('evidence') });
    await expect(drawer.getByText('delivery-evidence.txt')).toBeVisible();
    const issue = await page.evaluate(() => {
      const key = Object.keys(localStorage).find(item => item.startsWith('pf360-delivery-board-v1:'))!;
      return JSON.parse(localStorage.getItem(key)!).issues.find((item: {title:string}) => item.title === 'PF360 regression story — evidence');
    });
    expect(issue.details.persona).toContain('workspace manager');
    expect(issue.details.userGoal).toContain('review delivery progress');
    expect(issue.comments).toHaveLength(1);
    expect(issue.attachments[0].name).toBe('delivery-evidence.txt');
  });

  test('supports saved views, sprint tracker, and narrow viewport without page overflow', async ({ page }) => {
    await page.getByRole('tab', { name: 'List' }).click();
    await page.getByLabel('Name current view').fill('PF360 regression saved view');
    await page.getByRole('button', { name: 'Save view' }).click();
    await expect(page.getByLabel('Saved views')).toContainText('PF360 regression saved view');
    await page.locator('.delivery-header').getByRole('button', { name: 'Sprint tracker' }).click();
    await page.getByRole('button', { name: 'New sprint' }).click();
    const sprintDialog = page.locator('.delivery-sprint-form');
    await expect(sprintDialog).toBeVisible();
    await sprintDialog.locator('input[name="name"]').fill('PF360 regression sprint');
    await sprintDialog.locator('input[name="startDate"]').fill('2026-12-15');
    await sprintDialog.locator('input[name="endDate"]').fill('2026-12-29');
    await sprintDialog.getByRole('button', { name: 'Add sprint' }).click();
    await expect(page.locator('.delivery-sprint-picker strong', { hasText: 'PF360 regression sprint' })).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.delivery-header').getByRole('button', { name: 'Add new' }).click();
    await expect(page.getByRole('dialog', { name: 'Add work item' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
  test('scores backlog work, checks readiness, persists review and captures refinement view', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1600, height: 1100 });
    await page.getByRole('tab', { name: 'Backlog' }).click();
    await page.locator('.delivery-header').getByRole('button', { name: 'Add new' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add work item' });
    await chooseType(page, 'Task');
    await dialog.getByRole('textbox', { name: 'Title' }).fill('PF360 refinement scoring and readiness');
    await dialog.getByRole('textbox', { name: 'Description' }).fill('Prepare a scoped task for sprint review.');
    await dialog.getByRole('textbox', { name: 'Acceptance criteria' }).fill('The refinement score persists and readiness is visible.');
    await dialog.getByLabel('Assignee').selectOption({ index: 1 });
    await dialog.getByLabel('Estimate (points)').fill('2');
    await dialog.getByRole('button', { name: 'Add new' }).click();
    const drawer = page.locator('.delivery-drawer');
    await expect(drawer.getByRole('heading', { name: 'Value and readiness' })).toBeVisible();
    await drawer.getByLabel('Customer impact').selectOption('5');
    await drawer.getByLabel('Urgency').selectOption('4');
    await drawer.getByLabel('Effort').selectOption('2');
    await expect(drawer.locator('.delivery-score')).toContainText('40');
    await expect(drawer.getByText('Score 5 × 4 × 4 ÷ 2 = 40.', { exact: false })).toBeVisible();
    await expect(drawer.locator('.delivery-readiness-badge')).toHaveText('Ready');
    await drawer.getByLabel('Refinement notes').fill('Review with the delivery team before sprint assignment.');
    await drawer.getByRole('button', { name: 'Mark reviewed' }).click();
    const stored = await page.evaluate(() => {
      const key = Object.keys(localStorage).find(item => item.startsWith('pf360-delivery-board-v1:'))!;
      return JSON.parse(localStorage.getItem(key)!).issues.find((issue: {title:string}) => issue.title === 'PF360 refinement scoring and readiness');
    });
    expect(stored.refinement.impact).toBe(5);
    expect(stored.refinement.notes).toContain('Review with the delivery team');
    expect(stored.refinement.reviewedBy).toBeTruthy();
    await drawer.getByRole('button', { name: 'Close issue details' }).click();
    if (await page.getByRole('button', { name: 'Dismiss message' }).count()) await page.getByRole('button', { name: 'Dismiss message' }).click();
    if (testInfo.project.name === 'chromium') await page.screenshot({ path: resolve(process.cwd(), 'docs/images/screens/62-delivery-backlog-refinement.png'), fullPage: true, animations: 'disabled' });
    await page.reload();
    await new SidebarComponent(page).open('Delivery Board');
    await page.getByRole('tab', { name: 'Backlog' }).click();
    const row = page.locator('.delivery-list article').filter({ hasText: 'PF360 refinement scoring and readiness' });
    await expect(row).toContainText('Score 40');
    await expect(row.locator('.delivery-type')).toHaveText('Task');
    const listHead = page.locator('.delivery-list-head');
    await expect(listHead).toContainText('Type');
    await expect(listHead).toContainText('Work item');
    await expect(listHead).toContainText('Priority');
    await expect(listHead).toContainText('Assignee');
    await expect(listHead).toContainText('Status');
    const aligned = await row.evaluate(element => {
      const type = element.querySelector('.delivery-type')!.getBoundingClientRect();
      const title = element.querySelector('.delivery-list-title')!.getBoundingClientRect();
      return title.left >= type.right;
    });
    expect(aligned).toBe(true);
    await row.locator('.delivery-list-title').click();
    await expect(page.locator('.delivery-drawer .delivery-score')).toContainText('40');
    await page.getByRole('button', { name: 'Close issue details' }).click();
    await page.getByRole('button', { name: /Ready/ }).first().click();
    await page.getByLabel('Sort backlog').click();
    await page.getByRole('listbox', { name: 'Sort backlog options' }).getByRole('option', { name: 'Refinement score' }).click();
    await page.getByLabel('Name current view').fill('Ready refinement scoring');
    await page.getByRole('button', { name: 'Save view' }).click();
    const savedViews = page.getByLabel('Saved views');
    await expect(savedViews).toContainText('Ready refinement scoring');
    await page.locator('.delivery-refinement-summary').getByRole('button', { name: /All backlog/ }).click();
    await savedViews.selectOption({ label: 'Ready refinement scoring' });
    await expect(page.locator('.delivery-refinement-summary>button.active')).toContainText('Ready');
    await expect(page.getByLabel('Sort backlog')).toContainText('Refinement score');
    await page.locator('.delivery-refinement-summary').getByRole('button', { name: /All backlog/ }).click();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const bottomRow = page.locator('.delivery-list article').last();
    await bottomRow.locator('.delivery-list-status .delivery-icon-select-trigger').click();
    await expect(bottomRow.locator('.delivery-icon-select-menu.opens-up')).toBeVisible();
    await bottomRow.locator('.delivery-icon-select-menu').getByRole('option', { name: 'In Progress' }).click();
    await page.locator('.delivery-header').getByRole('button', { name: 'Sprint tracker' }).click();
    await page.getByRole('button', { name: 'New sprint' }).click();
    const sprintDialog = page.locator('.delivery-sprint-form');
    await sprintDialog.locator('input[name="name"]').fill('Refinement QA Sprint 1');
    await sprintDialog.locator('input[name="startDate"]').fill('2026-12-28');
    await sprintDialog.locator('input[name="endDate"]').fill('2027-01-10');
    await sprintDialog.getByRole('button', { name: 'Add sprint' }).click();
    await page.getByRole('tab', { name: 'Backlog' }).click();
    await page.locator('.delivery-header').getByRole('button', { name: 'Sprint tracker' }).click();
    await page.getByRole('button', { name: 'New sprint' }).click();
    await sprintDialog.locator('input[name="name"]').fill('Refinement QA Sprint 2');
    await sprintDialog.locator('input[name="startDate"]').fill('2027-01-11');
    await sprintDialog.locator('input[name="endDate"]').fill('2027-01-24');
    await sprintDialog.getByRole('button', { name: 'Add sprint' }).click();
    await page.getByRole('tab', { name: 'Backlog' }).click();
    const unreadyRow = page.locator('.delivery-list article').filter({ hasText: 'Flash Fiber billing alignment defect' }).first();
    await unreadyRow.getByRole('checkbox').check();
    await page.getByLabel('Add selected backlog issues to sprint').selectOption({ label: 'Refinement QA Sprint 1' });
    await expect(page.getByRole('status')).toContainText('still need refinement');
    await unreadyRow.getByRole('checkbox').uncheck();
    await row.getByRole('checkbox').check();
    page.once('dialog', dialog => dialog.accept());
    await page.getByLabel('Add selected backlog issues to sprint').selectOption({ label: 'Refinement QA Sprint 1' });
    await expect(page.locator('.delivery-list article').filter({ hasText: 'PF360 refinement scoring and readiness' })).toHaveCount(0);
  });
  test('imports editable defect CSV rows, custom fields, then exports XLSX and reflects linked defect status on board', async ({ page }) => {
    await new SidebarComponent(page).open('Defects');
    const id = `DEF-IMPORT-${Date.now()}`;
    const csv = ['ID,RFC,Title,Type,Status,Priority,Owner,Description,Expected,Actual,Component', `${id},,Imported board sync,UI,In progress,High,QA Owner,Repro steps,Expected state,Observed state,Delivery Board`].join('\n');
    await page.getByLabel('Import project defects CSV or Excel').setInputFiles({ name: 'project-defects.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    const review = page.locator('.defect-import-review');
    await expect(review).toBeVisible();
    await review.getByLabel('Edit Title row 1').fill('Imported board sync edited');
    await review.getByLabel('New defect field name').fill('Release train');
    await review.getByRole('button', { name: 'Add field' }).click();
    await review.getByLabel('Edit Release train row 1').fill('2026.12');
    await review.getByRole('button', { name: 'Delete field Component' }).click();
    await review.getByRole('button', { name: 'Save 1 defects' }).click();
    const defectRow = page.getByRole('row').filter({ hasText: id });
    await expect(defectRow).toContainText('Imported board sync edited');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download Excel' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('PF360-defects.xlsx');
    await new SidebarComponent(page).open('Delivery Board');
    await page.getByLabel('Search issues').fill(id);
    await expect(page.locator('.delivery-issue-card').filter({ hasText: id })).toContainText('Bug / Issue');
    await expect(page.locator('.delivery-issue-card').filter({ hasText: id })).toContainText('In Progress');
  });

  test('imports binary legacy XLS defect workbook', async ({ page }) => {
    await new SidebarComponent(page).open('Defects');
    const id = `DEF-XLS-${Date.now()}`;
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([['ID','RFC','Title','Type','Status','Priority','Owner','Description','Expected','Actual'],[id,'','Legacy XLS import','Functional','Open','Medium','QA','Step one','Expected','Actual']]);
    XLSX.utils.book_append_sheet(workbook,sheet,'Project defects');
    const bytes = XLSX.write(workbook,{type:'buffer',bookType:'xls'});
    await page.getByLabel('Import project defects CSV or Excel').setInputFiles({name:'legacy-defects.xls',mimeType:'application/vnd.ms-excel',buffer:bytes});
    await expect(page.locator('.defect-import-review')).toContainText('Project defects');
    await page.locator('.defect-import-review').getByRole('button',{name:'Save 1 defects'}).click();
    await expect(page.getByRole('row').filter({hasText:id})).toContainText('Legacy XLS import');
  });

});
