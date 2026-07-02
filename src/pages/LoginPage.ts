import { expect, Page } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/');
  }

  async login(email: string, password: string) {
    await this.page.getByTestId('email-input').fill(email);
    await this.page.getByTestId('password-input').fill(password);
    await this.page.getByTestId('login-button').click();
  }

  async expectError(message: RegExp | string) {
    await expect(this.page.getByTestId('login-error')).toContainText(message);
  }

  async goToForgotPassword() {
    await this.page.getByTestId('forgot-password-link').click();
  }
}
