import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { users, User } from './data/users';
import { cloneSeedTestCases, TestCaseRecord, TestPriority, TestStatus } from './data/testcases';
import { buildFailureExplainerPrompt, FailureContext } from '../src/ai/promptBuilder';
import { explainWithLlm, isLlmConfigured } from '../src/ai/llmClient';

const app = express();
const port = Number(process.env.PORT || 3000);
const publicDir = path.join(process.cwd(), 'app', 'public');
const sessions = new Map<string, { user: User; expiresAt: number }>();
const invalidAttempts = new Map<string, number>();
let testCases = cloneSeedTestCases();
let aiReports: AiReportRecord[] = [];

app.use(express.json());
app.use(express.static(publicDir));

interface AuthedRequest extends Request {
  user?: User;
  token?: string;
}

interface AiFailureRequest {
  testTitle?: string;
  testFile?: string;
  errorMessage?: string;
  expected?: string;
  actual?: string;
  pageUrl?: string;
  pageTitle?: string;
  screenshotPath?: string;
  tracePath?: string;
}

interface AiReport {
  failure_type: string;
  summary: string;
  probable_root_cause: string;
  suggested_fix: string;
  evidence: string[];
  confidence: string;
  recommended_owner: string;
}

interface AiReportRecord {
  id: string;
  provider: string;
  createdAt: string;
  source: 'llm' | 'local-demo';
  context: FailureContext;
  report: AiReport;
}

const statuses: TestStatus[] = ['passed', 'failed', 'blocked', 'not_run'];
const priorities: TestPriority[] = ['P0', 'P1', 'P2', 'P3'];

const shouldUseLiveDashboardAi = () => process.env.AI_DASHBOARD_MODE === 'live' && isLlmConfigured();

const requireAuth = (req: AuthedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer ', '');
  const session = sessions.get(token);

  if (!token || !session) {
    return res.status(401).json({ error: 'Unauthorized: valid bearer token required' });
  }

  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return res.status(401).json({ error: 'Session expired' });
  }

  req.user = session.user;
  req.token = token;
  return next();
};

const validateTestCasePayload = (payload: Partial<TestCaseRecord>) => {
  const errors: string[] = [];
  if (!payload.title || payload.title.trim().length < 5) errors.push('title must be at least 5 characters');
  if (!payload.module) errors.push('module is required');
  if (!payload.priority || !priorities.includes(payload.priority)) errors.push('priority must be P0, P1, P2, or P3');
  if (!payload.status || !statuses.includes(payload.status)) errors.push('status must be passed, failed, blocked, or not_run');
  return errors;
};

const buildLocalAiReport = (context: FailureContext): AiReport => {
  const hasExpectedActual = Boolean(context.expected || context.actual);
  const expectedMatchesSeedMismatch = context.expected === '999' && context.actual === '12';
  return {
    failure_type: expectedMatchesSeedMismatch ? 'test_script_issue' : hasExpectedActual ? 'data_issue' : 'unknown',
    summary: expectedMatchesSeedMismatch
      ? 'The assertion expects an unrealistic dashboard total of 999 while the seeded application data contains 12 test cases.'
      : 'The failure needs triage using the provided error, expected value, actual value, and page context.',
    probable_root_cause: expectedMatchesSeedMismatch
      ? 'The demo assertion was intentionally set to fail so the AI explainer has a concrete regression artifact to analyze.'
      : 'The expected and actual values do not align with the current test context or seeded application state.',
    suggested_fix: expectedMatchesSeedMismatch
      ? 'Update the assertion to use the seeded dashboard total or keep this scenario isolated as the intentional AI demo failure.'
      : 'Compare the test data setup with the assertion and update either the seed data or the test expectation.',
    evidence: [
      `Test: ${context.testTitle}`,
      `Error: ${context.errorMessage}`,
      context.expected ? `Expected: ${context.expected}` : 'Expected value was not provided',
      context.actual ? `Actual: ${context.actual}` : 'Actual value was not provided'
    ],
    confidence: expectedMatchesSeedMismatch ? 'high' : 'medium',
    recommended_owner: 'qa'
  };
};

const normalizeAiReport = (content: string, context: FailureContext): AiReport => {
  try {
    const parsed = JSON.parse(content) as Partial<AiReport>;
    return {
      failure_type: parsed.failure_type || 'unknown',
      summary: parsed.summary || 'AI response did not include a summary.',
      probable_root_cause: parsed.probable_root_cause || 'AI response did not include a probable root cause.',
      suggested_fix: parsed.suggested_fix || 'AI response did not include a suggested fix.',
      evidence: Array.isArray(parsed.evidence) ? parsed.evidence.map(String) : [`Error: ${context.errorMessage}`],
      confidence: parsed.confidence || 'low',
      recommended_owner: parsed.recommended_owner || 'qa'
    };
  } catch (_error) {
    return {
      ...buildLocalAiReport(context),
      summary: content.slice(0, 600) || 'AI returned a non-JSON response.'
    };
  }
};

const dashboardPayload = () => ({
  widgets: {
    total: testCases.length,
    passed: testCases.filter((testCase) => testCase.status === 'passed').length,
    failed: testCases.filter((testCase) => testCase.status === 'failed').length
  },
  recentExecutions: [...testCases].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8)
});

app.get('/', (_req, res) => res.sendFile(path.join(publicDir, 'index.html')));
app.get('/dashboard', (_req, res) => res.sendFile(path.join(publicDir, 'dashboard.html')));
app.get('/forgot-password', (_req, res) => res.sendFile(path.join(publicDir, 'forgot-password.html')));

app.post('/api/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  const normalizedEmail = (email || '').toLowerCase();
  const user = users.find((candidate) => candidate.email === normalizedEmail);
  const attempts = invalidAttempts.get(normalizedEmail) || 0;

  if (attempts >= 3) {
    return res.status(423).json({ error: 'Account temporarily locked after repeated invalid attempts' });
  }

  if (!user || user.password !== password) {
    invalidAttempts.set(normalizedEmail, attempts + 1);
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (user.locked) {
    return res.status(423).json({ error: 'Account is locked. Contact your administrator.' });
  }

  invalidAttempts.delete(normalizedEmail);
  const token = randomUUID();
  sessions.set(token, { user, expiresAt: Date.now() + 60 * 60 * 1000 });
  return res.json({ token, user: { email: user.email, name: user.name, role: user.role } });
});

app.post('/api/forgot-password', (req, res) => {
  const { email } = req.body as { email?: string };
  const userExists = users.some((user) => user.email === (email || '').toLowerCase());
  if (!userExists) return res.status(404).json({ error: 'Email address was not found' });
  return res.json({ message: 'Password reset instructions sent to your email.' });
});

app.post('/api/logout', requireAuth, (req: AuthedRequest, res) => {
  sessions.delete(req.token || '');
  return res.json({ message: 'Logged out' });
});

app.get('/api/session', requireAuth, (req: AuthedRequest, res) => {
  return res.json({ user: { email: req.user!.email, name: req.user!.name, role: req.user!.role } });
});

app.post('/api/session/expire', requireAuth, (req: AuthedRequest, res) => {
  const session = sessions.get(req.token || '');
  if (session) session.expiresAt = Date.now() - 1;
  return res.json({ message: 'Session expired for testing' });
});

app.get('/api/dashboard', requireAuth, (_req, res) => {
  return res.json(dashboardPayload());
});

app.get('/api/ai/status', requireAuth, (_req, res) => {
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  const liveDashboardAi = shouldUseLiveDashboardAi();
  return res.json({
    configured: isLlmConfigured(),
    provider,
    mode: liveDashboardAi ? 'live-llm' : 'local-demo'
  });
});

app.get('/api/ai/reports', requireAuth, (_req, res) => {
  return res.json({ data: aiReports });
});

app.post('/api/ai/analyze', requireAuth, async (req, res) => {
  const payload = req.body as AiFailureRequest;
  if (!payload.errorMessage || payload.errorMessage.trim().length < 5) {
    return res.status(400).json({ error: 'errorMessage must be at least 5 characters' });
  }

  const context: FailureContext = {
    testTitle: payload.testTitle || 'Manual dashboard failure analysis',
    testFile: payload.testFile || 'manual-ui-input',
    errorMessage: payload.errorMessage,
    expected: payload.expected,
    actual: payload.actual,
    pageUrl: payload.pageUrl,
    pageTitle: payload.pageTitle,
    screenshotPath: payload.screenshotPath,
    tracePath: payload.tracePath,
    timestamp: new Date().toISOString()
  };

  try {
    const source = shouldUseLiveDashboardAi() ? 'llm' : 'local-demo';
    const llmResponse = source === 'llm' ? await explainWithLlm(buildFailureExplainerPrompt(context)) : undefined;
    const report = llmResponse ? normalizeAiReport(llmResponse.content, context) : buildLocalAiReport(context);
    const record: AiReportRecord = {
      id: `AI-${Date.now()}`,
      provider: llmResponse?.provider || 'local-demo',
      createdAt: new Date().toISOString(),
      source,
      context,
      report
    };
    aiReports = [record, ...aiReports].slice(0, 8);
    return res.status(201).json(record);
  } catch (error) {
    const report = buildLocalAiReport(context);
    const record: AiReportRecord = {
      id: `AI-${Date.now()}`,
      provider: 'local-demo',
      createdAt: new Date().toISOString(),
      source: 'local-demo',
      context,
      report: {
        ...report,
        summary: `${report.summary} Live LLM analysis was unavailable: ${error instanceof Error ? error.message : String(error)}`
      }
    };
    aiReports = [record, ...aiReports].slice(0, 8);
    return res.status(201).json(record);
  }
});

app.get('/api/testcases', requireAuth, (req, res) => {
  if (req.query.fail === 'true') return res.status(500).json({ error: 'Simulated server error for failure testing' });
  if (req.query.rateLimit === 'true') return res.status(429).json({ error: 'Too many requests. Please retry later.' });

  const { status, sortBy } = req.query;
  let result = [...testCases];
  if (typeof status === 'string' && statuses.includes(status as TestStatus)) {
    result = result.filter((testCase) => testCase.status === status);
  }
  if (sortBy === 'priority') {
    result.sort((a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority));
  }
  if (sortBy === 'createdAt') {
    result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return res.json({ data: result });
});

app.post('/api/testcases', requireAuth, (req: AuthedRequest, res) => {
  const errors = validateTestCasePayload(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const now = new Date().toISOString();
  const testCase: TestCaseRecord = {
    id: `TC-${String(testCases.length + 1).padStart(3, '0')}-${Date.now()}`,
    title: req.body.title,
    module: req.body.module,
    priority: req.body.priority,
    status: req.body.status,
    createdBy: req.user!.email,
    createdAt: now
  };
  testCases.push(testCase);
  return res.status(201).json(testCase);
});

app.get('/api/testcases/:id', requireAuth, (req, res) => {
  const testCase = testCases.find((candidate) => candidate.id === req.params.id);
  if (!testCase) return res.status(404).json({ error: 'Test case not found' });
  return res.json(testCase);
});

app.put('/api/testcases/:id', requireAuth, (req, res) => {
  const index = testCases.findIndex((candidate) => candidate.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Test case not found' });
  const updated = { ...testCases[index], ...req.body, id: testCases[index].id };
  const errors = validateTestCasePayload(updated);
  if (errors.length) return res.status(400).json({ errors });
  testCases[index] = updated;
  return res.json(updated);
});

app.delete('/api/testcases/:id', requireAuth, (req, res) => {
  const before = testCases.length;
  testCases = testCases.filter((candidate) => candidate.id !== req.params.id);
  if (testCases.length === before) return res.status(404).json({ error: 'Test case not found' });
  return res.status(204).send();
});

app.post('/api/test/reset', (_req, res) => {
  sessions.clear();
  invalidAttempts.clear();
  testCases = cloneSeedTestCases();
  aiReports = [];
  return res.json({ message: 'Test data reset' });
});

app.listen(port, () => {
  console.log(`TestFlow Manager is running at http://localhost:${port}`);
});
