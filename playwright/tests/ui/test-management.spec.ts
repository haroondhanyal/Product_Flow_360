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
  test('imports every workbook sheet after title rows and preserves every original UAT column', async ({ page }) => {
    const input=page.getByLabel('Import test cases from Excel or CSV');
    const legacy=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(legacy,XLSX.utils.aoa_to_sheet([['Case Title','RFC','Steps','Build'],['Legacy XLS case','RFC-0248','Verify xls reader','legacy']]),'Legacy');
    const legacyBytes=XLSX.write(legacy,{type:'buffer',bookType:'xls'});
    await input.setInputFiles({name:'legacy-cases.xls',mimeType:'application/vnd.ms-excel',buffer:legacyBytes});
    await expect(page.getByRole('row').filter({hasText:'Legacy XLS case'})).toBeVisible();

    const workbook=XLSX.utils.book_new();
    const cases=[['UAT TEST CASES – RFC-25165','','','','','','','','','',''],['Offer coverage and validation cases','','','','','','','','','',''],['TC Number','Function','Connection Type','Order Type','Test Case','Test Procedure','Expected Result','Actual Result','Remarks','Testing Snap Shots','Order ID'],['1','Package visibility','Advance','New Sales','Verify all original UAT fields','Login to CRM\nSelect the package','Package is visible','Observed result','Imported note','screen.png','ORD-44']];
    for(const name of ['Sheet One','Sheet Two','Sheet Three','Sheet Four']){const sheetRows=cases.map((row,index)=>index===3?[row[0],row[1],row[2],row[3],`Verify ${name} imports all original UAT fields`,...row.slice(5)]:row);XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet(sheetRows),name);}
    const bytes=XLSX.write(workbook,{type:'buffer',bookType:'xlsx'});
    await input.setInputFiles({name:'four-sheet-cases.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:bytes});
    await expect(page.getByRole('button',{name:'Standard test cases',exact:true})).toBeVisible();
    const sheetTabs=page.getByRole('tab',{name:/four-sheet-cases\.xlsx/});
    await expect(sheetTabs).toHaveCount(4);
    await expect(page.getByRole('row').filter({hasText:'Verify Sheet One imports all original UAT fields'})).toBeVisible();
    await expect(page.getByLabel(/Testing Snap Shots for/)).toHaveValue('screen.png');
    await expect(page.getByLabel(/Order ID for/)).toHaveValue('ORD-44');
    const firstCase=page.getByRole('row').filter({hasText:'Verify Sheet One imports all original UAT fields'});
    const linkedRfc=firstCase.getByLabel(/Linked RFC for/);
    await expect(linkedRfc).toHaveValue('');
    await linkedRfc.selectOption('RFC-0248');
    await expect(linkedRfc).toHaveValue('RFC-0248');
    const owner=firstCase.getByLabel(/Owner for/);
    await expect(owner).toHaveValue('Unassigned');
    await owner.fill('QA Owner');
    await expect(owner).toHaveValue('QA Owner');
    await expect(firstCase.getByLabel(/Actual Result for/)).toHaveValue('Observed result');
    await firstCase.getByLabel(/Status for/).click();
    await page.getByRole('listbox',{name:/Status for/}).getByRole('option',{name:'Blocked'}).click();
    await expect(firstCase).toContainText('Blocked');
    await firstCase.getByRole('button',{name:'View',exact:true}).click();
    await expect(page.locator('.test-case-details').getByRole('heading',{name:'Testing Snap Shots',exact:true})).toBeVisible();
    await expect(page.locator('.test-case-details').getByRole('heading',{name:'Connection Type',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Close details'}).click();
    await sheetTabs.filter({hasText:'Sheet Four'}).click();
    await expect(page.getByRole('row').filter({hasText:'Verify Sheet Four imports all original UAT fields'})).toBeVisible();
  });
});
