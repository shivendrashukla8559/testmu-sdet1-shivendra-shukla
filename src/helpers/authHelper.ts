import { Page, expect } from '@playwright/test';
import { users } from '../fixtures/testData';
import { LoginPage } from '../pages/LoginPage';

export const loginViaUi = async (
  page: Page,
  user = users.admin
) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(user.email, user.password);
  await expect(page).toHaveURL(/\/dashboard/);
};
