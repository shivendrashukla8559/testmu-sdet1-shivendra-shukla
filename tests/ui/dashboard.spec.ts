import { expect, test } from '@playwright/test';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { loginViaUi } from '../../src/helpers/authHelper';
import { users } from '../../src/fixtures/testData';

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test('should load dashboard widgets after login', async ({ page }) => {
  await loginViaUi(page, users.admin);
  await new DashboardPage(page).expectLoaded();
  await expect(page.getByTestId('passed-widget')).toBeVisible();
  await expect(page.getByTestId('failed-widget')).toBeVisible();
});

test('should show accurate dashboard counts from API data', async ({ page, request }) => {
  await loginViaUi(page, users.admin);
  const dashboard = await new DashboardPage(page);
  await dashboard.expectLoaded();

  const login = await request.post('/api/login', { data: users.admin });
  const token = (await login.json()).token;
  const apiDashboard = await request.get('/api/dashboard', {
    headers: { Authorization: `Bearer ${token}` }
  });
  const body = await apiDashboard.json();

  await expect(page.getByTestId('total-widget')).toHaveText(String(body.widgets.total));
  await expect(page.getByTestId('passed-widget')).toHaveText(String(body.widgets.passed));
  await expect(page.getByTestId('failed-widget')).toHaveText(String(body.widgets.failed));
});

test('should filter recent executions by status', async ({ page }) => {
  await loginViaUi(page, users.admin);
  const dashboard = new DashboardPage(page);
  await dashboard.filterByStatus('failed');

  const statuses = await dashboard.statusCells().allTextContents();
  expect(statuses.length).toBeGreaterThan(0);
  expect(statuses.every((status) => status === 'failed')).toBeTruthy();
});

test('should sort test cases by priority or date', async ({ page }) => {
  await loginViaUi(page, users.admin);
  const dashboard = new DashboardPage(page);
  await dashboard.sortBy('priority');

  const priorities = await dashboard.priorityCells().allTextContents();
  const rank = ['P0', 'P1', 'P2', 'P3'];
  const sorted = [...priorities].sort((a, b) => rank.indexOf(a) - rank.indexOf(b));
  expect(priorities).toEqual(sorted);
});

test('should create edit and delete a test case from dashboard', async ({ page }) => {
  await loginViaUi(page, users.admin);
  const dashboard = new DashboardPage(page);
  const title = 'Checkout regression validates card decline';
  const updatedTitle = 'Checkout regression validates retry flow';

  await dashboard.createTestCase(title, 'Checkout', 'P1', 'failed');

  await expect(page.getByTestId('testcase-message')).toHaveText('Test case created.');
  await expect(page.getByTestId('total-widget')).toHaveText('13');
  await expect(page.getByRole('cell', { name: title })).toBeVisible();

  const createdRow = page.getByRole('row').filter({ hasText: title });
  await createdRow.getByTestId('edit-testcase-button').click();
  await page.getByTestId('testcase-title-input').fill(updatedTitle);
  await page.getByTestId('testcase-status-select').selectOption('passed');
  await page.getByTestId('save-testcase-button').click();

  await expect(page.getByTestId('testcase-message')).toHaveText('Test case updated.');
  await expect(page.getByRole('cell', { name: updatedTitle })).toBeVisible();

  const updatedRow = page.getByRole('row').filter({ hasText: updatedTitle });
  await updatedRow.getByTestId('delete-testcase-button').click();

  await expect(page.getByTestId('total-widget')).toHaveText('12');
  await expect(page.getByRole('cell', { name: updatedTitle })).toHaveCount(0);
});

test('should analyze a failed test from the AI explainer panel', async ({ page }) => {
  await loginViaUi(page, users.admin);
  const dashboard = new DashboardPage(page);

  await dashboard.analyzeDemoFailure();

  await expect(page.getByTestId('ai-result')).toBeVisible();
  await expect(page.getByTestId('ai-classification')).not.toBeEmpty();
  await expect(page.getByTestId('ai-summary')).not.toBeEmpty();
  await expect(page.getByTestId('ai-history-item')).toHaveCount(1);
});

test('should show admin-only widget for admin user', async ({ page }) => {
  await loginViaUi(page, users.admin);
  await expect(page.getByTestId('admin-widget')).toBeVisible();
});

test('should hide admin-only widget for QA user', async ({ page }) => {
  await loginViaUi(page, users.qa);
  await expect(page.getByTestId('admin-widget')).toBeHidden();
});

test('should render dashboard correctly on mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loginViaUi(page, users.admin);

  await expect(page.getByTestId('total-widget')).toBeVisible();
  await expect(page.getByTestId('status-filter')).toBeVisible();
  await expect(page.getByTestId('executions-table-body')).toBeVisible();
});
