import fs from 'node:fs/promises';
import path from 'node:path';
import { LlmAttempt } from './llmClient';
import { FAILURE_EXPLAINER_PROMPT_VERSION, FAILURE_REPORT_SCHEMA_VERSION } from './promptBuilder';

const outputDir = path.join(process.cwd(), 'sample-output');

const failureTypes = ['application_bug', 'test_script_issue', 'environment_issue', 'data_issue', 'unknown'] as const;
const confidenceLevels = ['low', 'medium', 'high'] as const;
const owners = ['qa', 'developer', 'devops', 'product'] as const;

type FailureType = (typeof failureTypes)[number];
type Confidence = (typeof confidenceLevels)[number];
type Owner = (typeof owners)[number];

export interface FailureAnalysisReport {
  failure_type: FailureType;
  summary: string;
  probable_root_cause: string;
  suggested_fix: string;
  evidence: string[];
  confidence: Confidence;
  recommended_owner: Owner;
}

export interface ReportMetadata {
  model?: string;
  promptVersion?: string;
  schemaVersion?: string;
  latencyMs?: number;
  fallbackUsed?: boolean;
  attempts?: LlmAttempt[];
}

const isOneOf = <T extends readonly string[]>(value: unknown, allowed: T): value is T[number] =>
  typeof value === 'string' && allowed.includes(value);

const cleanJson = (rawContent: string) => rawContent.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();

const stringOrFallback = (value: unknown, fallback: string) => {
  if (typeof value === 'string' && value.trim()) return value.trim();
  return fallback;
};

export const normalizeFailureReport = (rawContent: string) => {
  const validationWarnings: string[] = [];
  let parsed: Record<string, unknown>;

  try {
    parsed = JSON.parse(cleanJson(rawContent));
  } catch (error) {
    validationWarnings.push(`LLM response was not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
    parsed = {};
  }

  const failureType = isOneOf(parsed.failure_type, failureTypes) ? parsed.failure_type : 'unknown';
  if (failureType === 'unknown' && parsed.failure_type !== 'unknown') validationWarnings.push('failure_type was missing or outside the allowed enum.');

  const confidence = isOneOf(parsed.confidence, confidenceLevels) ? parsed.confidence : 'low';
  if (confidence === 'low' && parsed.confidence !== 'low') validationWarnings.push('confidence was missing or outside the allowed enum.');

  const owner = isOneOf(parsed.recommended_owner, owners) ? parsed.recommended_owner : 'qa';
  if (owner === 'qa' && parsed.recommended_owner !== 'qa') validationWarnings.push('recommended_owner was missing or outside the allowed enum.');

  const evidence = Array.isArray(parsed.evidence)
    ? parsed.evidence.map((item) => String(item).trim()).filter(Boolean)
    : [];
  if (!evidence.length) validationWarnings.push('evidence was missing or empty.');

  const report: FailureAnalysisReport = {
    failure_type: failureType,
    summary: stringOrFallback(parsed.summary, 'The LLM response did not include a usable summary.'),
    probable_root_cause: stringOrFallback(parsed.probable_root_cause, 'The LLM response did not include a usable root cause.'),
    suggested_fix: stringOrFallback(parsed.suggested_fix, 'Review the failed assertion, test data, and runtime evidence.'),
    evidence: evidence.length ? evidence : ['No structured evidence was returned by the LLM.'],
    confidence,
    recommended_owner: owner
  };

  return {
    report,
    validation: {
      valid: validationWarnings.length === 0,
      warnings: validationWarnings
    }
  };
};

export const writeFailureReports = async (provider: string, rawContent: string, metadata: ReportMetadata = {}) => {
  await fs.mkdir(outputDir, { recursive: true });
  const normalized = normalizeFailureReport(rawContent);
  const report = {
    generatedAt: new Date().toISOString(),
    provider,
    model: metadata.model || 'not-recorded',
    promptVersion: metadata.promptVersion || FAILURE_EXPLAINER_PROMPT_VERSION,
    schemaVersion: metadata.schemaVersion || FAILURE_REPORT_SCHEMA_VERSION,
    latencyMs: metadata.latencyMs ?? null,
    fallbackUsed: Boolean(metadata.fallbackUsed),
    attempts: metadata.attempts || [],
    validation: normalized.validation,
    ...normalized.report
  };

  const jsonPath = path.join(outputDir, 'ai-failure-report.json');
  const markdownPath = path.join(outputDir, 'ai-failure-report.md');
  await fs.writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`);
  await fs.writeFile(
    markdownPath,
    `# AI Failure Report\n\n` +
      `**Provider:** ${provider}\n\n` +
      `**Model:** ${report.model}\n\n` +
      `**Prompt Version:** ${report.promptVersion}\n\n` +
      `**Schema Version:** ${report.schemaVersion}\n\n` +
      `**Latency:** ${report.latencyMs === null ? 'not recorded' : `${report.latencyMs}ms`}\n\n` +
      `**Fallback Used:** ${report.fallbackUsed ? 'yes' : 'no'}\n\n` +
      `**Failure Type:** ${report.failure_type}\n\n` +
      `**Confidence:** ${report.confidence}\n\n` +
      `**Recommended Owner:** ${report.recommended_owner}\n\n` +
      `**Schema Valid:** ${report.validation.valid ? 'yes' : 'no'}\n\n` +
      `## Summary\n${report.summary}\n\n` +
      `## Probable Root Cause\n${report.probable_root_cause}\n\n` +
      `## Suggested Fix\n${report.suggested_fix}\n\n` +
      `## Evidence\n${report.evidence.map((item: string) => `- ${item}`).join('\n')}\n\n` +
      `## Model Attempts\n${
        report.attempts.length
          ? report.attempts
              .map(
                (attempt: LlmAttempt) =>
                  `- ${attempt.model}: ${attempt.status} (${attempt.latencyMs}ms)${attempt.error ? ` - ${attempt.error.slice(0, 180)}` : ''}`
              )
              .join('\n')
          : '- No attempt metadata recorded'
      }\n\n` +
      `## Validation Warnings\n${
        report.validation.warnings.length ? report.validation.warnings.map((warning: string) => `- ${warning}`).join('\n') : '- None'
      }\n`
  );
  return { jsonPath, markdownPath, report };
};
