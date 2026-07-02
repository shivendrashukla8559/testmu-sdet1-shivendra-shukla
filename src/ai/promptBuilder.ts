export interface FailureContext {
  testTitle: string;
  testFile: string;
  errorMessage: string;
  expected?: string;
  actual?: string;
  pageUrl?: string;
  pageTitle?: string;
  screenshotPath?: string;
  tracePath?: string;
  apiContext?: unknown;
  timestamp: string;
}

export const FAILURE_EXPLAINER_PROMPT_VERSION = 'failure-explainer-v2';
export const FAILURE_REPORT_SCHEMA_VERSION = 'ai-failure-report-schema-v1';

export const buildFailureExplainerPrompt = (context: FailureContext) => `
You are an AI Failure Explainer Agent for a Playwright TypeScript regression framework.

Prompt version: ${FAILURE_EXPLAINER_PROMPT_VERSION}
Required report schema: ${FAILURE_REPORT_SCHEMA_VERSION}

Analyze this failed test and return JSON only with this exact structure:
{
  "failure_type": "application_bug | test_script_issue | environment_issue | data_issue | unknown",
  "summary": "",
  "probable_root_cause": "",
  "suggested_fix": "",
  "evidence": [],
  "confidence": "low | medium | high",
  "recommended_owner": "qa | developer | devops | product"
}

Failure context:
${JSON.stringify(context, null, 2)}

Rules:
- Do not include markdown fences.
- Classify based only on the evidence provided.
- If expected and actual values conflict because the assertion is unrealistic, classify as test_script_issue.
- Use only the allowed enum values shown in the JSON shape.
- Evidence must be an array of short strings tied to the provided context.
- Keep the response concise enough to paste into a defect triage comment.
`;
