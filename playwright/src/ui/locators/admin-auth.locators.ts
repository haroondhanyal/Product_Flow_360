import { type Page } from '@playwright/test';
export const adminAuthLocators = (page: Page) => ({
  queue: page.getByRole('heading', { name: 'Team account directory' }),
  resetQueue: page.getByRole('heading', { name: 'Password reset requests' }),
  accountRow: (email: string) => page.locator('.admin-board .requests').first().getByRole('row').filter({ hasText: email }),
  resetRow: (email: string) => page.locator('.admin-board .requests').nth(1).getByRole('row').filter({ hasText: email }),
  approveReset: (name: string) => page.locator('.admin-board .requests').nth(1).getByRole('row').filter({ hasText: name }).getByRole('button', { name: 'Approve reset' }),
  rejectReset: (name: string) => page.locator('.admin-board .requests').nth(1).getByRole('row').filter({ hasText: name }).getByRole('button', { name: 'Reject reset' }),
  recoveryCode: (email: string) => page.locator('.admin-board .requests').nth(1).getByRole('row').filter({ hasText: email }).locator('strong'),
});
