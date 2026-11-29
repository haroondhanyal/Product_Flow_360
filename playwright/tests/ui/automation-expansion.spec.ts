import { test, expect, type Page } from '@playwright/test';
import { LoginPage } from '../../src/ui/pages/login.page';
import { SidebarComponent } from '../../src/ui/components/sidebar.component';
import { lifecycleLocators } from '../../src/ui/locators/lifecycle.locators';
import { rtmLocators } from '../../src/ui/locators/rtm.locators';
import { testCaseLocators } from '../../src/ui/locators/test-case.locators';
import { environment } from '../../config/environment';
import { brandAllure } from '../../src/utils/allure';

test.afterEach(async ({ page }, testInfo) => {
  if (page.isClosed()) return;
  await testInfo.attach('UI acceptance screenshot', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
});

type PageCheck = [string, (page: Page) => Promise<void>];

async function openModule(page: Page, nav: string, heading: RegExp | string) {
  const login = new LoginPage(page);
  await login.open();
  await login.login(environment.userEmail, environment.userPassword);
  await new SidebarComponent(page).open(nav);
  await expect(page.locator('header strong').first()).toContainText(heading);
}

const lifecycleModules = [
  { nav: 'Defects', screen: 'Defects', singular: 'defect' },
  { nav: 'Requirements', screen: 'Requirements', singular: 'requirement' },
  { nav: 'Revenue assurance', screen: 'Revenue assurance', singular: 'revenue check' },
  { nav: 'Billing validation', screen: 'Billing validation', singular: 'billing check' },
  { nav: 'Releases', screen: 'Releases', singular: 'release' },
];

const lifecycleChecks = [
  'board loads persisted records',
  'status workflow and filters are present',
  'search narrows records and restores the board',
  'create and cancel keeps the page usable',
];
const caseTypes = ['@smoke', '@uat', '@negative', '@e2e', '@regression'];

for (const [moduleIndex, module] of lifecycleModules.entries()) {
  for (const [checkIndex, check] of lifecycleChecks.entries()) {
    const id = 301 + moduleIndex * lifecycleChecks.length + checkIndex;
    test(`@ui ${caseTypes[checkIndex]} PF360-UI-${id} ${module.nav} ${check}`, async ({ page }) => {
      await brandAllure(`${module.nav} Automation Expansion`);
      await openModule(page, module.nav, module.screen);
      const l = lifecycleLocators(page, module.screen, module.singular);

      if (checkIndex === 0) {
        await expect(l.table).toBeVisible();
        await expect(l.table.locator('tbody tr').first()).toBeVisible();
        await expect(l.search).toBeVisible();
      } else if (checkIndex === 1) {
        await expect(l.statuses).toBeVisible();
        await expect(l.filterRfc).toBeVisible();
        await expect(l.filterRfc.locator('option').first()).toHaveText(/All RFCs/);
      } else if (checkIndex === 2) {
        const rowCount = await l.table.locator('tbody tr').count();
        await l.search.fill('PF360-no-match-expansion');
        await expect(l.table.locator('tbody tr')).toHaveCount(0);
        await expect(page.locator('.lifecycle-board .empty')).toBeVisible();
        await l.search.clear();
        await expect(l.table.locator('tbody tr')).toHaveCount(rowCount);
      } else {
        await l.create.click();
        await expect(l.formHeading).toBeVisible();
        await expect(l.title).toBeVisible();
        await expect(l.owner).toBeVisible();
        await l.cancel.click();
        await expect(l.formHeading).toHaveCount(0);
        await expect(l.table).toBeVisible();
      }
    });
  }
}

const testChecks: PageCheck[] = [
  ['test board and records render', async (page: Page) => {
    const l = testCaseLocators(page);
    await expect(l.board).toBeVisible();
    await expect(l.board.locator('tbody tr').first()).toBeVisible();
  }],
  ['stage filter exposes the complete lifecycle', async (page: Page) => {
    const l = testCaseLocators(page);
    const status = page.getByRole('combobox', { name: 'Filter test status' });
    await expect(status).toBeVisible();
    await status.click();
    const options = page.getByRole('listbox', { name: 'Filter test status' }).getByRole('option');
    await expect(options).toContainText(['All statuses', 'Draft', 'Ready', 'In progress', 'Passed', 'Failed', 'Blocked']);
  }],
  ['RFC filter is available beside search', async (page: Page) => {
    const toolbar = page.locator('.test-management .test-toolbar');
    await expect(toolbar.locator('input[type="search"], input[placeholder*="Search"]')).toBeVisible();
    await expect(toolbar.getByRole('combobox', { name: /RFC/i })).toBeVisible();
  }],
  ['new test case form can be opened and dismissed', async (page: Page) => {
    const l = testCaseLocators(page);
    await l.create.click();
    await expect(l.editorHeading).toBeVisible();
    await expect(l.steps).toBeVisible();
    await expect(l.expected).toBeVisible();
    await l.cancel.click();
    await expect(l.editorHeading).toHaveCount(0);
  }],
  ['test board remains inside the viewport', async (page: Page) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }],
];

for (const [index, [name, verify]] of testChecks.entries()) {
  test(`@ui ${caseTypes[index]} PF360-UI-${321 + index} Test management ${name}`, async ({ page }) => {
    await brandAllure('Test Management Automation Expansion');
    await openModule(page, 'Test management', /Test management/);
    await verify(page);
  });
}

const rtmChecks: PageCheck[] = [
  ['saved matrices and table render', async (page: Page) => {
    const l = rtmLocators(page);
    const saved = page.getByRole('combobox', { name: 'Project RTM documents' });
    await expect(saved).toBeVisible();
    await saved.selectOption({ index: 1 });
    await expect(l.table).toBeVisible();
    await expect(l.table.locator('tbody tr').first()).toBeVisible();
  }],
  ['RTM create and import actions are visible', async (page: Page) => {
    const l = rtmLocators(page);
    await expect(l.create).toBeVisible();
    await expect(l.import).toBeVisible();
  }],
  ['RTM editor exposes a valid volume selector', async (page: Page) => {
    const l = rtmLocators(page);
    await l.create.click();
    await expect(l.name).toBeVisible();
    await expect(l.volume.locator('option')).toHaveCount(7);
    await l.cancel.click();
  }],
  ['RTM search is available', async (page: Page) => {
    const l = rtmLocators(page);
    await page.getByRole('combobox', { name: 'Project RTM documents' }).selectOption({ index: 1 });
    await expect(page.getByPlaceholder(/Search requirements, test cases or custom fields/i)).toBeVisible();
  }],
  ['RTM table stays within its scroll container', async (page: Page) => {
    const l = rtmLocators(page);
    await page.getByRole('combobox', { name: 'Project RTM documents' }).selectOption({ index: 1 });
    await expect(page.locator('.rtm-page .table-scroll')).toBeVisible();
    const overflow = await page.locator('.rtm-page').evaluate(el => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }],
];

for (const [index, [name, verify]] of rtmChecks.entries()) {
  test(`@ui ${caseTypes[index]} PF360-UI-${326 + index} RTM ${name}`, async ({ page }) => {
    await brandAllure('RTM Automation Expansion');
    await openModule(page, 'RTM', 'RTM');
    await verify(page);
  });
}

const workspaceChecks: PageCheck[] = [
  ['project member cards render in a responsive grid', async (page: Page) => {
    await expect(page.getByRole('heading', { name: /Project members & requests/i })).toBeVisible();
    await expect(page.locator('.project-collab-grid > article').first()).toBeVisible();
  }],
  ['team manager opens with a project-specific title', async (page: Page) => {
    const card = page.locator('.project-collab-grid > article').first();
    const projectName = (await card.locator('strong').first().innerText()).trim();
    await card.getByRole('button', { name: /Manage team|View project team/ }).click();
    await expect(page.locator('.project-team-dialog')).toBeVisible();
    await expect(page.locator('.project-team-dialog')).toContainText(projectName);
  }],
  ['project team dialog stays centered in the viewport', async (page: Page) => {
    await page.locator('.project-collab-grid > article').first().getByRole('button', { name: /Manage team|View project team/ }).click();
    const bounds = await page.locator('.project-team-dialog').boundingBox();
    const viewport = page.viewportSize()!;
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.y).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewport.height + 1);
  }],
  ['invitation tabs and search controls are usable', async (page: Page) => {
    await page.locator('.project-collab-grid > article').first().getByRole('button', { name: /Manage team|View project team/ }).click();
    await expect(page.getByRole('tab', { name: /PTCL colleague/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Email address/i })).toBeVisible();
    await expect(page.getByPlaceholder(/Search by name, email or department/i)).toBeVisible();
  }],
  ['closing team manager restores the project grid', async (page: Page) => {
    await page.locator('.project-collab-grid > article').first().getByRole('button', { name: /Manage team|View project team/ }).click();
    await page.getByRole('button', { name: 'Close project team' }).click();
    await expect(page.locator('.project-team-dialog')).toHaveCount(0);
    await expect(page.locator('.project-collab-grid')).toBeVisible();
  }],
];

for (const [index, [name, verify]] of workspaceChecks.entries()) {
  test(`@ui ${caseTypes[index]} PF360-UI-${331 + index} Workspace tools ${name}`, async ({ page }) => {
    await brandAllure('Workspace Tools Automation Expansion');
    await openModule(page, 'Workspace tools', /Workspace tools/);
    await verify(page);
  });
}

const settingsChecks: PageCheck[] = [
  ['workspace themes are available as selectable cards', async (page: Page) => {
    const group = page.getByRole('group', { name: 'Workspace theme' });
    await expect(group).toBeVisible();
    await expect(group.locator('button.theme-card')).toHaveCount(20);
  }],
  ['theme cards expose readable names and descriptions', async (page: Page) => {
    const cards = page.locator('.theme-grid button.theme-card');
    await expect(cards.first()).toBeVisible();
    await expect(cards.first()).toContainText(/.+/);
    await expect(cards.first().locator('.theme-description')).toBeVisible();
  }],
  ['selected theme is visibly marked', async (page: Page) => {
    await expect(page.locator('.theme-grid button.theme-card.chosen')).toHaveCount(1);
  }],
  ['theme preview renders workspace chrome', async (page: Page) => {
    const preview = page.locator('.theme-grid .theme-preview').first();
    await expect(preview.locator('.preview-sidebar')).toBeVisible();
    await expect(preview.locator('.preview-body')).toBeVisible();
  }],
  ['theme settings remain inside the viewport', async (page: Page) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }],
];

for (const [index, [name, verify]] of settingsChecks.entries()) {
  test(`@ui ${caseTypes[index]} PF360-UI-${336 + index} Settings ${name}`, async ({ page }) => {
    await brandAllure('Settings Automation Expansion');
    await openModule(page, 'Settings', 'Settings');
    await verify(page);
  });
}
