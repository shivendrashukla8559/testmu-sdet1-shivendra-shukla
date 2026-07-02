export type TestStatus = 'passed' | 'failed' | 'blocked' | 'not_run';
export type TestPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface TestCaseRecord {
  id: string;
  title: string;
  module: string;
  priority: TestPriority;
  status: TestStatus;
  createdBy: string;
  createdAt: string;
}

export const seedTestCases: TestCaseRecord[] = [
  { id: 'TC-001', title: 'Admin can log in with valid credentials', module: 'Login', priority: 'P0', status: 'passed', createdBy: 'admin@testflow.ai', createdAt: '2026-06-01T09:00:00.000Z' },
  { id: 'TC-002', title: 'Invalid login shows clear error', module: 'Login', priority: 'P0', status: 'failed', createdBy: 'qa@testflow.ai', createdAt: '2026-06-02T09:00:00.000Z' },
  { id: 'TC-003', title: 'Locked user is blocked from login', module: 'Login', priority: 'P1', status: 'passed', createdBy: 'qa@testflow.ai', createdAt: '2026-06-03T09:00:00.000Z' },
  { id: 'TC-004', title: 'Forgot password email is accepted', module: 'Login', priority: 'P2', status: 'blocked', createdBy: 'qa@testflow.ai', createdAt: '2026-06-04T09:00:00.000Z' },
  { id: 'TC-005', title: 'Dashboard shows regression totals', module: 'Dashboard', priority: 'P0', status: 'passed', createdBy: 'admin@testflow.ai', createdAt: '2026-06-05T09:00:00.000Z' },
  { id: 'TC-006', title: 'Dashboard filters by execution status', module: 'Dashboard', priority: 'P1', status: 'passed', createdBy: 'qa@testflow.ai', createdAt: '2026-06-06T09:00:00.000Z' },
  { id: 'TC-007', title: 'Dashboard sorts by priority', module: 'Dashboard', priority: 'P2', status: 'not_run', createdBy: 'qa@testflow.ai', createdAt: '2026-06-07T09:00:00.000Z' },
  { id: 'TC-008', title: 'Admin widget is visible only to admin', module: 'Dashboard', priority: 'P1', status: 'failed', createdBy: 'admin@testflow.ai', createdAt: '2026-06-08T09:00:00.000Z' },
  { id: 'TC-009', title: 'API rejects missing token', module: 'REST API', priority: 'P0', status: 'passed', createdBy: 'qa@testflow.ai', createdAt: '2026-06-09T09:00:00.000Z' },
  { id: 'TC-010', title: 'API validates payload schema', module: 'REST API', priority: 'P1', status: 'failed', createdBy: 'qa@testflow.ai', createdAt: '2026-06-10T09:00:00.000Z' },
  { id: 'TC-011', title: 'API returns 404 for missing test case', module: 'REST API', priority: 'P2', status: 'passed', createdBy: 'qa@testflow.ai', createdAt: '2026-06-11T09:00:00.000Z' },
  { id: 'TC-012', title: 'API simulates rate limiting', module: 'REST API', priority: 'P3', status: 'not_run', createdBy: 'admin@testflow.ai', createdAt: '2026-06-12T09:00:00.000Z' }
];

export const cloneSeedTestCases = () => seedTestCases.map((testCase) => ({ ...testCase }));
