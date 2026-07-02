import { TestInfo, Page } from '@playwright/test';
import {
  buildFailureExplainerPrompt,
  FailureContext,
  FAILURE_EXPLAINER_PROMPT_VERSION,
  FAILURE_REPORT_SCHEMA_VERSION
} from './promptBuilder';
import { explainWithLlm, isLlmConfigured } from './llmClient';
import { writeFailureReports } from './reportWriter';

export const explainFailureIfConfigured = async (
  page: Page,
  testInfo: TestInfo,
  error: unknown,
  expected?: string,
  actual?: string,
  apiContext?: unknown
) => {
  if (!isLlmConfigured()) {
    console.log(
      'AI Failure Explainer skipped: add GEMINI_API_KEY with LLM_PROVIDER=gemini or OPENAI_API_KEY with LLM_PROVIDER=openai to make a real LLM call.'
    );
    return;
  }

  const screenshotPath = testInfo.outputPath('ai-failure-screenshot.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });

  const context: FailureContext = {
    testTitle: testInfo.title,
    testFile: testInfo.file,
    errorMessage: error instanceof Error ? error.message : String(error),
    expected,
    actual,
    pageUrl: page.url(),
    pageTitle: await page.title(),
    screenshotPath,
    tracePath: testInfo.outputPath('trace.zip'),
    apiContext,
    timestamp: new Date().toISOString()
  };

  // Failure Explainer was selected over a Flaky Test Classifier because this challenge needs immediate,
  // single-run triage value: what failed, why it likely failed, and who should own the next action.
  const prompt = buildFailureExplainerPrompt(context);
  try {
    const llmResponse = await explainWithLlm(prompt);
    const artifacts = await writeFailureReports(llmResponse.provider, llmResponse.content, {
      model: llmResponse.model,
      promptVersion: FAILURE_EXPLAINER_PROMPT_VERSION,
      schemaVersion: FAILURE_REPORT_SCHEMA_VERSION,
      latencyMs: llmResponse.latencyMs,
      fallbackUsed: llmResponse.fallbackUsed,
      attempts: llmResponse.attempts
    });
    await testInfo.attach('ai-failure-report', { path: artifacts.markdownPath, contentType: 'text/markdown' });
  } catch (llmError) {
    const errorMessage = llmError instanceof Error ? llmError.message : String(llmError);
    const fallbackReport = {
      failure_type: 'environment_issue',
      summary: 'The test failed as expected for the AI demo, but the live LLM request could not complete.',
      probable_root_cause: errorMessage,
      suggested_fix:
        'Verify the Gemini model name, project quota, billing status, and API key permissions, then rerun npm run test:ai.',
      evidence: [
        `Test: ${context.testTitle}`,
        `Expected: ${expected || 'not provided'}`,
        `Actual: ${actual || 'not provided'}`,
        `LLM error: ${errorMessage}`
      ],
      confidence: 'high',
      recommended_owner: 'devops'
    };
    const artifacts = await writeFailureReports('gemini-error', JSON.stringify(fallbackReport), {
      model: process.env.GEMINI_MODEL || 'gemini-fallback-chain',
      promptVersion: FAILURE_EXPLAINER_PROMPT_VERSION,
      schemaVersion: FAILURE_REPORT_SCHEMA_VERSION,
      fallbackUsed: true
    });
    await testInfo.attach('ai-failure-report', { path: artifacts.markdownPath, contentType: 'text/markdown' });
    console.log(`AI Failure Explainer live call failed, wrote environment report instead: ${errorMessage}`);
  }
};
