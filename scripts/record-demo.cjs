const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');

const projectRoot = process.cwd();
const port = 3010;
const baseURL = `http://localhost:${port}`;
const outputDir = path.join(projectRoot, 'sample-output', 'demo-videos');
const rawDir = path.join(outputDir, 'raw');
const mp4Path = path.join(outputDir, 'testflow-ai-demo.mp4');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const waitForServer = async (server) => {
  const deadline = Date.now() + 20_000;
  let output = '';
  server.stdout.on('data', (chunk) => {
    output += chunk.toString();
  });
  server.stderr.on('data', (chunk) => {
    output += chunk.toString();
  });

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseURL}/api/test/reset`, { method: 'POST' });
      if (response.ok) return;
    } catch (_error) {
      await sleep(250);
    }
  }
  throw new Error(`Timed out waiting for demo server.\n${output}`);
};

const caption = async (page, text) => {
  await page.evaluate((message) => {
    const existing = document.querySelector('#demo-caption');
    const element = existing || document.createElement('div');
    element.id = 'demo-caption';
    element.textContent = message;
    element.style.position = 'fixed';
    element.style.left = '24px';
    element.style.right = '24px';
    element.style.bottom = '22px';
    element.style.zIndex = '9999';
    element.style.background = 'rgba(18, 34, 53, 0.94)';
    element.style.color = '#fff';
    element.style.border = '1px solid rgba(255,255,255,0.18)';
    element.style.borderRadius = '8px';
    element.style.boxShadow = '0 16px 36px rgba(0,0,0,0.24)';
    element.style.font = '700 22px Inter, Segoe UI, Arial, sans-serif';
    element.style.lineHeight = '1.3';
    element.style.padding = '16px 18px';
    element.style.pointerEvents = 'none';
    if (!existing) document.body.appendChild(element);
  }, text);
  await sleep(900);
};

const run = async () => {
  await fs.mkdir(rawDir, { recursive: true });
  await fs.rm(rawDir, { recursive: true, force: true });
  await fs.mkdir(rawDir, { recursive: true });

  const server = spawn(process.execPath, ['dist/app/server.js'], {
    cwd: projectRoot,
    env: { ...process.env, PORT: String(port), AI_DASHBOARD_MODE: 'demo' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let browser;
  let context;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    context = await browser.newContext({
      baseURL,
      viewport: { width: 1280, height: 720 },
      recordVideo: { dir: rawDir, size: { width: 1280, height: 720 } }
    });
    const page = await context.newPage();

    await page.goto('/');
    await caption(page, 'TestFlow Manager: AI-native QA workspace for Login, Dashboard, API, and failure analysis');
    await page.getByTestId('email-input').fill('admin@testflow.ai');
    await page.getByTestId('password-input').fill('Admin@123');
    await caption(page, 'Login flow: admin signs in with seeded test credentials');
    await page.getByTestId('login-button').click();
    await page.getByTestId('total-widget').waitFor({ state: 'visible' });

    await caption(page, 'Dashboard: live regression metrics, role-aware admin widget, and recent execution ledger');
    await sleep(900);

    await page.getByTestId('status-filter').selectOption('failed');
    await caption(page, 'Dashboard validation: filter recent executions by failed status');
    await page.getByTestId('sort-select').selectOption('priority');
    await caption(page, 'Dashboard validation: sort test cases by business priority');

    await page.getByTestId('status-filter').selectOption('');
    await page.getByTestId('sort-select').selectOption('createdAt');
    await page.getByTestId('testcase-title-input').scrollIntoViewIfNeeded();
    await caption(page, 'Test case management: create, edit, and delete through the UI backed by REST APIs');
    await page.getByTestId('testcase-title-input').fill('Payment retry regression generated during demo');
    await page.getByTestId('testcase-module-input').fill('Payments');
    await page.getByTestId('testcase-priority-select').selectOption('P1');
    await page.getByTestId('testcase-status-select').selectOption('failed');
    await page.getByTestId('save-testcase-button').click();
    await page.getByRole('cell', { name: 'Payment retry regression generated during demo' }).waitFor({ state: 'visible' });
    await caption(page, 'The new test case appears immediately and dashboard counts refresh');

    const createdRow = page.getByRole('row').filter({ hasText: 'Payment retry regression generated during demo' });
    await createdRow.getByTestId('edit-testcase-button').click();
    await page.getByTestId('testcase-title-input').fill('Payment retry regression reviewed by QA');
    await page.getByTestId('testcase-status-select').selectOption('passed');
    await page.getByTestId('save-testcase-button').click();
    await page.getByRole('cell', { name: 'Payment retry regression reviewed by QA' }).waitFor({ state: 'visible' });
    await caption(page, 'Edit flow: QA updates title and status, proving full CRUD coverage');

    await page.getByTestId('ai-test-title-input').scrollIntoViewIfNeeded();
    await caption(page, 'AI Failure Explainer: paste or load failed-test evidence and generate a triage report');
    await page.getByTestId('load-demo-failure-button').click();
    await page.getByTestId('analyze-failure-button').click();
    await page.getByTestId('ai-result').waitFor({ state: 'visible' });
    await caption(page, 'AI output: failure type, confidence, probable root cause, suggested fix, and report history');

    await page.getByTestId('executions-table-body').scrollIntoViewIfNeeded();
    await caption(page, 'Automation proof: Playwright covers UI, API, mobile dashboard, and live LLM failure analysis');
    await sleep(1200);

    await page.close();
    await context.close();
    context = undefined;
    await browser.close();
    browser = undefined;
  } finally {
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    if (!server.killed) server.kill();
  }

  const rawFiles = await fs.readdir(rawDir);
  const webmFile = rawFiles.find((file) => file.endsWith('.webm'));
  if (!webmFile) throw new Error('Playwright did not produce a WebM video.');
  const webmPath = path.join(rawDir, webmFile);

  await new Promise((resolve, reject) => {
    const ffmpeg = spawn(
      'ffmpeg',
      ['-y', '-i', webmPath, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4Path],
      { cwd: projectRoot, stdio: 'inherit' }
    );
    ffmpeg.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg failed with code ${code}`))));
  });

  console.log(`Demo video created: ${mp4Path}`);
  console.log(`Raw WebM source: ${webmPath}`);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
