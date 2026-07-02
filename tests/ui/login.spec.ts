import { expect, test } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { users } from '../../src/fixtures/testData';

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test('should login successfully with valid admin credentials', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(users.admin.email, users.admin.password);
  await expect(page).toHaveURL(/\/dashboard/);
  await new DashboardPage(page).expectLoaded();
});

test('should reject invalid credentials', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login('unknown@testflow.ai', 'Wrong@123');
  await loginPage.expectError('Invalid email or password');
});

test('should show forgot password success message for valid email', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.goToForgotPassword();
  await page.getByTestId('forgot-email-input').fill(users.admin.email);
  await page.getByTestId('forgot-submit-button').click();
  await expect(page.getByTestId('forgot-success')).toContainText('Password reset instructions sent');
});

test('should block locked account login', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(users.locked.email, users.locked.password);
  await loginPage.expectError('Account is locked');
});

test('should show temporary lock message after repeated invalid attempts', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await loginPage.login(users.qa.email, `Wrong@12${attempt}`);
    await loginPage.expectError('Invalid email or password');
  }

  await loginPage.login(users.qa.email, users.qa.password);
  await loginPage.expectError('Account temporarily locked');
});

test('should redirect user to login after session expiry', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(users.admin.email, users.admin.password);
  await expect(page).toHaveURL(/\/dashboard/);

  await new DashboardPage(page).expireSession();
  await expect(page).toHaveURL(/session=expired/);
  await loginPage.expectError('Session expired');
});
