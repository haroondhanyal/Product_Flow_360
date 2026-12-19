import { test, expect } from '@playwright/test';
import { LoginPage } from '../../src/ui/pages/login.page';
import { SidebarComponent } from '../../src/ui/components/sidebar.component';

const widths = [320, 360, 390, 430, 600, 768, 820, 1024];
const modules = [
  'Overview', 'My work', 'WorkForce 360', 'Products', 'Delivery Board', 'Product strategy',
  'Change requests', 'Requirements', 'Test management', 'Defects', 'RTM', 'UAT approvals',
  'Telecom configuration', 'Billing validation', 'Revenue assurance', 'Releases', 'Reports', 'Workspace tools',
];

test.describe('@ui @responsive Responsive phone and tablet layouts', () => {
  test('delivery workspace and create form fit common phone and tablet widths', async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await login.login();
    await new SidebarComponent(page).open('Delivery Board');

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.getByRole('heading', { name: 'Delivery Board' })).toBeVisible();
      const pageWidth = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
      expect(pageWidth.content, `page should not overflow at ${width}px`).toBeLessThanOrEqual(pageWidth.viewport + 1);

      await page.locator('.delivery-header').getByRole('button', { name: 'Add new' }).click();
      const dialog = page.getByRole('dialog', { name: 'Add work item' });
      await expect(dialog).toBeVisible();
      const bounds = await dialog.boundingBox();
      expect(bounds, `create dialog should have bounds at ${width}px`).not.toBeNull();
      expect(bounds!.x, `create dialog should stay inside left edge at ${width}px`).toBeGreaterThanOrEqual(-1);
      expect(bounds!.x + bounds!.width, `create dialog should stay inside right edge at ${width}px`).toBeLessThanOrEqual(width + 1);
      const innerOverflow = await dialog.evaluate(element => element.scrollWidth > element.clientWidth + 1);
      expect(innerOverflow, `create dialog content should not overflow at ${width}px`).toBe(false);
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toHaveCount(0);
    }
  });

  test('change request and workforce views remain usable at phone and tablet widths', async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await login.login();
    const sidebar = new SidebarComponent(page);

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      if (width <= 650) await page.getByRole('button', { name: 'Toggle navigation' }).click();
      await sidebar.open('Change requests');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      expect(overflow, `change requests should not overflow at ${width}px`).toBe(false);

      if (width <= 650) await page.getByRole('button', { name: 'Toggle navigation' }).click();
      await sidebar.open('WorkForce 360');
      await expect(page.getByRole('heading', { name: 'WorkForce 360', exact: true })).toBeVisible();
      const workforceOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      expect(workforceOverflow, `WorkForce should not overflow at ${width}px`).toBe(false);
    }
  });

  test('all workspace modules avoid page-level horizontal overflow on phones and tablets', async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await login.login();
    const sidebar = new SidebarComponent(page);

    for (const width of [320, 360, 390, 430, 600, 768, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      for (const module of modules) {
        if (width <= 650) await page.getByRole('button', { name: 'Toggle navigation' }).click();
        await sidebar.open(module);
        await expect(page.getByRole('button', { name: module, exact: true })).toHaveClass(/selected/);
        const pageWidth = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
        expect(pageWidth.content, `${module} should not overflow at ${width}px`).toBeLessThanOrEqual(pageWidth.viewport + 1);
      }
    }
  });

  test('change request and WorkForce forms stay contained at phone and small-tablet widths', async ({ page }) => {
    const login = new LoginPage(page);
    await login.open();
    await login.login();
    const sidebar = new SidebarComponent(page);

    for (const width of [320, 360, 390, 430, 600, 768]) {
      await page.setViewportSize({ width, height: 900 });
      if (width <= 650) await page.getByRole('button', { name: 'Toggle navigation' }).click();
      await sidebar.open('Change requests');
      await page.locator('.page-heading-actions').getByRole('button', { name: 'New request' }).click();
      const requestDialog = page.getByRole('dialog', { name: 'New change request' });
      await expect(requestDialog).toBeVisible();
      const requestBounds = await requestDialog.boundingBox();
      expect(requestBounds, `request form should have bounds at ${width}px`).not.toBeNull();
      expect(requestBounds!.x).toBeGreaterThanOrEqual(-1);
      expect(requestBounds!.x + requestBounds!.width).toBeLessThanOrEqual(width + 1);
      expect(await requestDialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1), `request form should not overflow at ${width}px`).toBe(true);
      await requestDialog.getByRole('button', { name: 'Close dialog' }).click();

      if (width <= 650) await page.getByRole('button', { name: 'Toggle navigation' }).click();
      await sidebar.open('WorkForce 360');
      await page.getByRole('button', { name: 'New task' }).click();
      const taskDialog = page.getByRole('dialog', { name: 'Create task' });
      await expect(taskDialog).toBeVisible();
      const taskBounds = await taskDialog.boundingBox();
      expect(taskBounds, `task form should have bounds at ${width}px`).not.toBeNull();
      expect(taskBounds!.x).toBeGreaterThanOrEqual(-1);
      expect(taskBounds!.x + taskBounds!.width).toBeLessThanOrEqual(width + 1);
      expect(await taskDialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1), `task dialog should not overflow at ${width}px`).toBe(true);
      expect(await taskDialog.locator('.wf-form').evaluate(element => element.scrollWidth <= element.clientWidth + 1), `task form should not overflow at ${width}px`).toBe(true);
      await taskDialog.getByRole('button', { name: 'Close task form' }).click();
    }
  });
});
