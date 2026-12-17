import { test, expect } from '@playwright/test';
import { LoginPage } from '../../src/ui/pages/login.page';
import { SidebarComponent } from '../../src/ui/components/sidebar.component';
import { TestCasePage } from '../../src/ui/pages/test-case.page';
import { brandAllure } from '../../src/utils/allure';
import * as XLSX from 'xlsx';

test.describe('@ui @testcase @regression Test Management', () => {
  test.beforeEach(async ({ page }) => { const login = new LoginPage(page); await login.open(); await login.login(); await new SidebarComponent(page).open('Test management'); await new TestCasePage(page).expectBoard(); });
  test('positive: standard fields and Smoke/Regression types are present', async ({ page }) => { await brandAllure('Test Case Management'); await page.getByRole('button', { name: 'New test case', exact: true }).click(); for (const label of ['Test case title', 'Objective', 'Preconditions', 'Steps', 'Test data', 'Expected result', 'Remarks']) await expect(page.getByText(label, { exact: true })).toBeVisible(); await page.getByRole('combobox', { name: 'Test stage' }).click(); await expect(page.getByRole('listbox', { name: 'Test stage' }).getByRole('option')).toContainText(['Smoke', 'Regression']); });
  test('negative: cancelling a blank test case keeps the board unchanged', async ({ page }) => { await page.getByRole('button', { name: 'New test case', exact: true }).click(); await page.getByRole('button', { name: 'Cancel', exact: true }).click(); await expect(page.getByRole('button', { name: 'New test case', exact: true })).toBeVisible(); });
  test('imports XLS and XLSX workbooks directly using common test case headings', async ({ page }) => {
    const input=page.getByLabel('Import test cases from Excel or CSV');
    for (const bookType of ['xls','xlsx'] as const) {
      const id=`TC-UPLOAD-${bookType}-${Date.now()}`;
      const workbook=XLSX.utils.book_new();
      const sheet=XLSX.utils.aoa_to_sheet([['Case ID','Test Case Title','RFC ID','Test Steps','Expected Outcome','Assigned To','Test Stage'],[id,`Direct ${bookType.toUpperCase()} test case`,'RFC-0248','Open workbook\nVerify fields','Test imports directly','QA Owner','QA']]);
      XLSX.utils.book_append_sheet(workbook,sheet,'Test Cases');
      const bytes=XLSX.write(workbook,{type:'buffer',bookType});
      await input.setInputFiles({name:`test-cases.${bookType}`,mimeType:bookType==='xls'?'application/vnd.ms-excel':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:bytes});
      await expect(page.getByRole('row').filter({hasText:`Direct ${bookType.toUpperCase()} test case`})).toBeVisible();
      await expect(page.getByText(`${id}`,{exact:true})).toBeVisible();
    }
  });
});
