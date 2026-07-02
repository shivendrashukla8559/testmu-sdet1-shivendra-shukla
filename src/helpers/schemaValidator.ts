import { expect } from '@playwright/test';

const validStatuses = ['passed', 'failed', 'blocked', 'not_run'];
const validPriorities = ['P0', 'P1', 'P2', 'P3'];

export const expectValidTestCaseSchema = (testCase: Record<string, unknown>) => {
  expect(testCase).toEqual(
    expect.objectContaining({
      id: expect.any(String),
      title: expect.any(String),
      module: expect.any(String),
      priority: expect.any(String),
      status: expect.any(String),
      createdBy: expect.any(String),
      createdAt: expect.any(String)
    })
  );
  expect(validPriorities).toContain(testCase.priority);
  expect(validStatuses).toContain(testCase.status);
  expect(Date.parse(String(testCase.createdAt))).not.toBeNaN();
};
