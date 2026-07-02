import { expect, test } from '@playwright/test';
import { ApiClient } from '../../src/helpers/apiClient';
import { expectValidTestCaseSchema } from '../../src/helpers/schemaValidator';
import { validTestCasePayload } from '../../src/fixtures/testData';

test.describe.configure({ mode: 'serial' });

let token: string;

test.beforeEach(async ({ request }) => {
  const apiClient = new ApiClient(request);
  await apiClient.resetTestData();
  token = await apiClient.login();
});

test('should reject requests without auth token', async ({ request }) => {
  const response = await request.get('/api/testcases');
  expect(response.status()).toBe(401);
});

test('should allow valid token to fetch test cases', async ({ request }) => {
  const apiClient = new ApiClient(request);
  const response = await request.get('/api/testcases', { headers: apiClient.authHeaders(token) });
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.data.length).toBeGreaterThan(0);
});

test('should create a test case with valid payload', async ({ request }) => {
  const apiClient = new ApiClient(request);
  const response = await request.post('/api/testcases', {
    headers: apiClient.authHeaders(token),
    data: validTestCasePayload
  });
  expect(response.status()).toBe(201);
  expectValidTestCaseSchema(await response.json());
});

test('should reject invalid payload with 400', async ({ request }) => {
  const apiClient = new ApiClient(request);
  const response = await request.post('/api/testcases', {
    headers: apiClient.authHeaders(token),
    data: { title: 'Bad', priority: 'P9' }
  });
  expect(response.status()).toBe(400);
  expect((await response.json()).errors).toContain('title must be at least 5 characters');
});

test('should update an existing test case', async ({ request }) => {
  const apiClient = new ApiClient(request);
  const created = await request.post('/api/testcases', {
    headers: apiClient.authHeaders(token),
    data: validTestCasePayload
  });
  const testCase = await created.json();

  const response = await request.put(`/api/testcases/${testCase.id}`, {
    headers: apiClient.authHeaders(token),
    data: { ...validTestCasePayload, status: 'passed' }
  });

  expect(response.ok()).toBeTruthy();
  expect((await response.json()).status).toBe('passed');
});

test('should delete a test case', async ({ request }) => {
  const apiClient = new ApiClient(request);
  const created = await request.post('/api/testcases', {
    headers: apiClient.authHeaders(token),
    data: validTestCasePayload
  });
  const testCase = await created.json();

  const response = await request.delete(`/api/testcases/${testCase.id}`, {
    headers: apiClient.authHeaders(token)
  });
  expect(response.status()).toBe(204);
});

test('should return 404 for missing test case', async ({ request }) => {
  const apiClient = new ApiClient(request);
  const response = await request.get('/api/testcases/TC-MISSING', {
    headers: apiClient.authHeaders(token)
  });
  expect(response.status()).toBe(404);
});

test('should validate response schema', async ({ request }) => {
  const apiClient = new ApiClient(request);
  const response = await request.get('/api/testcases/TC-001', {
    headers: apiClient.authHeaders(token)
  });
  expectValidTestCaseSchema(await response.json());
});

test('should simulate rate limit with 429', async ({ request }) => {
  const apiClient = new ApiClient(request);
  const response = await request.get('/api/testcases?rateLimit=true', {
    headers: apiClient.authHeaders(token)
  });
  expect(response.status()).toBe(429);
});

test('should handle simulated server error with 500', async ({ request }) => {
  const apiClient = new ApiClient(request);
  const response = await request.get('/api/testcases?fail=true', {
    headers: apiClient.authHeaders(token)
  });
  expect(response.status()).toBe(500);
});
