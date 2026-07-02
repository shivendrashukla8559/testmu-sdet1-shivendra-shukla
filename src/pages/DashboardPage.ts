import { expect, Page } from '@playwright/test';

export class DashboardPage {
  constructor(private readonly page: Page) {}

  async expectLoaded() {
    await expect(this.page.getByRole('heading', { name: 'TestFlow Manager' })).toBeVisible();
    await expect(this.page.getByTestId('total-widget')).toBeVisible();
  }

  async filterByStatus(status: 'passed' | 'failed' | 'blocked' | 'not_run') {
    await this.page.getByTestId('status-filter').selectOption(status);
  }

  async sortBy(sortBy: 'priority' | 'createdAt') {
    await this.page.getByTestId('sort-select').selectOption(sortBy);
  }

  rows() {
    return this.page.getByTestId('execution-row');
  }

  statusCells() {
    return this.page.getByTestId('status-cell');
  }

  priorityCells() {
    return this.page.getByTestId('priority-cell');
  }

  async createTestCase(title: string, module: string, priority = 'P1', status = 'failed') {
    await this.page.getByTestId('testcase-title-input').fill(title);
    await this.page.getByTestId('testcase-module-input').fill(module);
    await this.page.getByTestId('testcase-priority-select').selectOption(priority);
    await this.page.getByTestId('testcase-status-select').selectOption(status);
    await this.page.getByTestId('save-testcase-button').click();
  }

  async analyzeDemoFailure() {
    await this.page.getByTestId('analyze-failure-button').click();
  }

  async expireSession() {
    await this.page.getByTestId('expire-session-button').click();
  }
}
