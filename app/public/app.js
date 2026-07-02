const tokenKey = 'testflow_token';
let currentTestCases = [];

const token = () => window.localStorage.getItem(tokenKey);

const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

const api = async (path, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token()) headers.Authorization = `Bearer ${token()}`;
  const response = await fetch(path, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const body = contentType.includes('application/json') ? await response.json() : {};
  if (!response.ok) {
    const error = new Error(body.error || (body.errors || []).join(', ') || 'Request failed');
    error.status = response.status;
    throw error;
  }
  return body;
};

const showMessage = (element, message, variant = 'success') => {
  if (!element) return;
  element.textContent = message;
  element.classList.remove('success', 'error');
  element.classList.add(variant);
  element.hidden = false;
};

const hideMessage = (element) => {
  if (element) element.hidden = true;
};

const requireDashboardSession = async () => {
  try {
    const session = await api('/api/session');
    document.querySelector('[data-testid="user-role"]').textContent = session.user.role;
    const adminWidget = document.querySelector('[data-testid="admin-widget"]');
    if (session.user.role === 'admin') adminWidget.hidden = false;
    await renderDashboard();
    await renderAiStatus();
    await renderAiHistory();
  } catch (_error) {
    window.localStorage.removeItem(tokenKey);
    window.location.href = '/?session=expired';
  }
};

const renderRows = (items) => {
  const body = document.querySelector('[data-testid="executions-table-body"]');
  if (!body) return;
  body.innerHTML = items
    .map(
      (item) => `
        <tr data-testid="execution-row" data-id="${escapeHtml(item.id)}">
          <td>${escapeHtml(item.id)}</td>
          <td>${escapeHtml(item.title)}</td>
          <td>${escapeHtml(item.module)}</td>
          <td data-testid="priority-cell">${escapeHtml(item.priority)}</td>
          <td><span data-testid="status-cell" class="status-pill status-${escapeHtml(item.status)}">${escapeHtml(item.status)}</span></td>
          <td>${new Date(item.createdAt).toLocaleDateString()}</td>
          <td>
            <div class="row-actions">
              <button data-testid="edit-testcase-button" class="secondary" type="button" data-action="edit" data-id="${escapeHtml(item.id)}">Edit</button>
              <button data-testid="delete-testcase-button" class="danger" type="button" data-action="delete" data-id="${escapeHtml(item.id)}">Delete</button>
            </div>
          </td>
        </tr>`
    )
    .join('');
  document.querySelector('[data-testid="table-count"]').textContent = `${items.length} shown`;
};

const renderDashboard = async () => {
  const dashboard = await api('/api/dashboard');
  document.querySelector('[data-testid="total-widget"]').textContent = dashboard.widgets.total;
  document.querySelector('[data-testid="passed-widget"]').textContent = dashboard.widgets.passed;
  document.querySelector('[data-testid="failed-widget"]').textContent = dashboard.widgets.failed;

  const status = document.querySelector('[data-testid="status-filter"]').value;
  const sortBy = document.querySelector('[data-testid="sort-select"]').value;
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (sortBy) query.set('sortBy', sortBy);
  const testCases = await api(`/api/testcases?${query.toString()}`);
  currentTestCases = testCases.data;
  renderRows(currentTestCases);
};

const resetTestCaseForm = () => {
  const form = document.querySelector('#testcase-form');
  if (!form) return;
  form.reset();
  form.elements.id.value = '';
  form.elements.priority.value = 'P0';
  form.elements.status.value = 'passed';
  document.querySelector('[data-testid="form-title"]').textContent = 'Create test case';
  document.querySelector('[data-testid="save-testcase-button"]').textContent = 'Save Test Case';
  hideMessage(document.querySelector('[data-testid="testcase-message"]'));
};

const fillTestCaseForm = (testCase) => {
  const form = document.querySelector('#testcase-form');
  if (!form) return;
  form.elements.id.value = testCase.id;
  form.elements.title.value = testCase.title;
  form.elements.module.value = testCase.module;
  form.elements.priority.value = testCase.priority;
  form.elements.status.value = testCase.status;
  document.querySelector('[data-testid="form-title"]').textContent = `Edit ${testCase.id}`;
  document.querySelector('[data-testid="save-testcase-button"]').textContent = 'Update Test Case';
  hideMessage(document.querySelector('[data-testid="testcase-message"]'));
};

const renderAiStatus = async () => {
  const badge = document.querySelector('[data-testid="ai-mode-badge"]');
  if (!badge) return;
  const status = await api('/api/ai/status');
  badge.textContent = status.mode === 'live-llm' ? `${status.provider} live` : 'local demo';
};

const renderAiReport = (record) => {
  const result = document.querySelector('[data-testid="ai-result"]');
  if (!result) return;
  result.hidden = false;
  document.querySelector('[data-testid="ai-classification"]').textContent = record.report.failure_type.replaceAll('_', ' ');
  document.querySelector('[data-testid="ai-confidence"]').textContent = `${record.report.confidence} confidence`;
  document.querySelector('[data-testid="ai-summary"]').textContent = record.report.summary;
  document.querySelector('[data-testid="ai-root-cause"]').textContent = `Root cause: ${record.report.probable_root_cause}`;
  document.querySelector('[data-testid="ai-fix"]').textContent = `Fix: ${record.report.suggested_fix}`;
};

const renderAiHistory = async () => {
  const history = document.querySelector('[data-testid="ai-history"]');
  if (!history) return;
  const reports = await api('/api/ai/reports');
  history.innerHTML = reports.data
    .map(
      (record) => `
        <div data-testid="ai-history-item" class="history-item">
          <strong>${escapeHtml(record.report.failure_type.replaceAll('_', ' '))}</strong>
          <span>${escapeHtml(record.context.testTitle)}</span>
        </div>`
    )
    .join('');
};

document.querySelector('#login-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const error = document.querySelector('[data-testid="login-error"]');
  hideMessage(error);
  try {
    const response = await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email: form.get('email'), password: form.get('password') })
    });
    window.localStorage.setItem(tokenKey, response.token);
    window.location.href = '/dashboard';
  } catch (requestError) {
    showMessage(error, requestError.message, 'error');
  }
});

document.querySelector('#forgot-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const success = document.querySelector('[data-testid="forgot-success"]');
  const error = document.querySelector('[data-testid="forgot-error"]');
  hideMessage(success);
  hideMessage(error);
  try {
    const response = await api('/api/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: form.get('email') })
    });
    showMessage(success, response.message);
  } catch (requestError) {
    showMessage(error, requestError.message, 'error');
  }
});

document.querySelector('#testcase-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.querySelector('[data-testid="testcase-message"]');
  hideMessage(message);
  const payload = {
    title: form.elements.title.value,
    module: form.elements.module.value,
    priority: form.elements.priority.value,
    status: form.elements.status.value
  };
  const id = form.elements.id.value;
  try {
    await api(id ? `/api/testcases/${encodeURIComponent(id)}` : '/api/testcases', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    showMessage(message, id ? 'Test case updated.' : 'Test case created.');
    resetTestCaseForm();
    await renderDashboard();
  } catch (requestError) {
    showMessage(message, requestError.message, 'error');
  }
});

document.querySelector('[data-testid="reset-form-button"]')?.addEventListener('click', resetTestCaseForm);

document.querySelector('[data-testid="executions-table-body"]')?.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const testCase = currentTestCases.find((item) => item.id === button.dataset.id);
  if (!testCase) return;
  if (button.dataset.action === 'edit') {
    fillTestCaseForm(testCase);
  }
  if (button.dataset.action === 'delete') {
    await api(`/api/testcases/${encodeURIComponent(testCase.id)}`, { method: 'DELETE' });
    resetTestCaseForm();
    await renderDashboard();
  }
});

document.querySelector('#ai-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = document.querySelector('[data-testid="analyze-failure-button"]');
  button.textContent = 'Analyzing';
  button.disabled = true;
  try {
    const record = await api('/api/ai/analyze', {
      method: 'POST',
      body: JSON.stringify({
        testTitle: form.elements.testTitle.value,
        testFile: 'tests/ai/failure-explainer-demo.spec.ts',
        errorMessage: form.elements.errorMessage.value,
        expected: form.elements.expected.value,
        actual: form.elements.actual.value,
        pageUrl: '/dashboard',
        pageTitle: 'TestFlow Manager | Dashboard'
      })
    });
    renderAiReport(record);
    await renderAiHistory();
  } finally {
    button.textContent = 'Analyze Failure';
    button.disabled = false;
  }
});

document.querySelector('[data-testid="load-demo-failure-button"]')?.addEventListener('click', () => {
  const form = document.querySelector('#ai-form');
  form.elements.testTitle.value = 'Dashboard total should match seeded data';
  form.elements.expected.value = '999';
  form.elements.actual.value = '12';
  form.elements.errorMessage.value = 'Expected Total Test Cases to equal 999, but dashboard showed 12.';
});

document.querySelector('[data-testid="status-filter"]')?.addEventListener('change', renderDashboard);
document.querySelector('[data-testid="sort-select"]')?.addEventListener('change', renderDashboard);

document.querySelector('[data-testid="logout-button"]')?.addEventListener('click', async () => {
  try {
    await api('/api/logout', { method: 'POST' });
  } finally {
    window.localStorage.removeItem(tokenKey);
    window.location.href = '/';
  }
});

document.querySelector('[data-testid="expire-session-button"]')?.addEventListener('click', async () => {
  await api('/api/session/expire', { method: 'POST' });
  try {
    await renderDashboard();
  } catch (_error) {
    window.localStorage.removeItem(tokenKey);
    window.location.href = '/?session=expired';
  }
});

if (window.location.pathname === '/' && new URLSearchParams(window.location.search).get('session') === 'expired') {
  showMessage(document.querySelector('[data-testid="login-error"]'), 'Session expired. Please sign in again.', 'error');
}

if (window.location.pathname === '/dashboard') {
  requireDashboardSession();
}
