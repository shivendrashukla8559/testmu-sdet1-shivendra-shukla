import { APIRequestContext, expect } from '@playwright/test';
import { users } from '../fixtures/testData';

export class ApiClient {
  constructor(private readonly request: APIRequestContext) {}

  async resetTestData() {
    const response = await this.request.post('/api/test/reset');
    expect(response.ok()).toBeTruthy();
  }

  async login(email = users.admin.email, password = users.admin.password) {
    const response = await this.request.post('/api/login', {
      data: { email, password }
    });
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    return body.token as string;
  }

  authHeaders(token: string) {
    return { Authorization: `Bearer ${token}` };
  }
}
