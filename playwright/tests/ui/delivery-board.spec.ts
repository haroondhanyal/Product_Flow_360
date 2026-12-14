import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { LoginPage } from '../../src/ui/pages/login.page';
import { SidebarComponent } from '../../src/ui/components/sidebar.component';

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
    await expect(dialog.getByText('Story details')).toBeVisible();
    await expect(dialog.getByLabel('As a (persona)')).toBeVisible();
    if (testInfo.project.name === 'chromium') await page.screenshot({ path: resolve(process.cwd(), 'docs/images/screens/53-delivery-story-form.png') });
    await chooseType(page, 'Epic');
    await expect(dialog.getByText('Epic outcomes')).toBeVisible();
    await expect(dialog.getByLabel('Success metric')).toBeVisible();
    await chooseType(page, 'Task');
    await expect(dialog.getByText('Work planning')).toBeVisible();
    await expect(dialog.getByLabel('Task checklist')).toBeVisible();
    await chooseType(page, 'Bug');
    await expect(dialog.getByText('Bug report')).toBeVisible();
    await expect(dialog.getByLabel('Steps to reproduce')).toBeVisible();
    await expect(dialog.getByLabel('Expected result')).toBeVisible();
    await expect(dialog.getByLabel('Actual result')).toBeVisible();
    if (testInfo.project.name === 'chromium') await page.screenshot({ path: resolve(process.cwd(), 'docs/images/screens/54-delivery-bug-form.png') });
    await expect(dialog.getByLabel('Assignee')).toBeVisible();
    await expect(dialog.getByLabel('Sprint')).toBeVisible();
  });

  test('creates a canonical Bug and synchronizes board status back to Defects', async ({ page }) => {
    await page.locator('.delivery-header').getByRole('button', { name: 'Add new' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add work item' });
    await chooseType(page, 'Bug');
    await dialog.getByPlaceholder('Describe the work').fill('PF360 regression bug — delivery sync');
    await dialog.getByLabel('Steps to reproduce').fill('1. Open Delivery Board\n2. Move defect to In Progress');
    await dialog.getByLabel('Expected result').fill('Defects status mirrors the board.');
    await dialog.getByLabel('Actual result').fill('Status remains stale.');
    await dialog.getByRole('button', { name: 'Add new' }).click();
    const drawer = page.locator('.delivery-drawer');
    await expect(drawer.getByText('Bug', { exact: true })).toBeVisible();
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
    await dialog.getByPlaceholder('Describe the work').fill('PF360 regression story — evidence');
    await dialog.getByLabel('As a (persona)').fill('workspace manager');
    await dialog.getByLabel('I want to').fill('review delivery progress');
    await dialog.getByLabel('So that').fill('I can resolve blockers early');
    await dialog.getByRole('button', { name: 'Add new' }).click();
    const drawer = page.locator('.delivery-drawer');
    await drawer.getByLabel('Add a comment').fill('Regression note from Playwright');
    await drawer.getByRole('button', { name: 'Comment' }).click();
    await drawer.getByLabel('Add issue attachment').setInputFiles({ name: 'delivery-evidence.txt', mimeType: 'text/plain', buffer: Buffer.from('evidence') });
    await expect(drawer.getByText('delivery-evidence.txt')).toBeVisible();
    const issue = await page.evaluate(() => {
      const key = Object.keys(localStorage).find(item => item.startsWith('pf360-delivery-board-v1:'))!;
      return JSON.parse(localStorage.getItem(key)!).issues.find((item: {title:string}) => item.title === 'PF360 regression story — evidence');
    });
    expect(issue.details.persona).toBe('workspace manager');
    expect(issue.details.userGoal).toBe('review delivery progress');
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
});
