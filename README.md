# AI Regression Copilot for a Mini Test Management Platform

## Problem Statement

TestMu's challenge asks for a realistic AI-native quality engineering deliverable: a local product, structured regression test generation, Playwright UI/API automation, and a real LLM-powered failure explainer.

This project demonstrates how AI can reduce regression testing effort by helping with test generation, automation-ready scenario design, and automated failure analysis.

## How This Solves the Sprint Ticket

`TestFlow Manager` is a small test management app with login, forgot password, dashboard, token auth, test case CRUD APIs, dashboard CRUD controls, and an in-app AI Failure Explainer panel. Around it, the repository includes Playwright TypeScript tests, generated Gherkin scenarios, prompt engineering notes, and an AI Failure Explainer Agent that sends failed-test context to Gemini or OpenAI when a real API key is provided.

## Tech Stack

- Node.js, Express, TypeScript
- Playwright Test
- Page Object Model for UI tests
- Gemini API as primary LLM provider
- OpenAI API as optional fallback
- GitHub Actions for CI-safe regression

## Architecture

The app runs locally on `http://localhost:3000`. Express serves static frontend pages and JSON APIs backed by deterministic in-memory seed data. The npm test scripts build the TypeScript project, start the compiled app through `scripts/run-playwright.cjs`, run Playwright UI/API tests, and stop the app cleanly. `playwright.config.ts` still includes a standard `webServer` configuration for reviewers who run Playwright directly. The intentional AI demo is isolated in `tests/ai`.

## Folder Structure

```text
app/                  Express app, seed data, static UI
src/pages/            Playwright Page Objects
src/helpers/          API client, auth helper, schema validation
src/ai/               LLM client, prompt builder, report writer, failure agent
tests/ui/             Login and dashboard regression tests
tests/api/            REST API regression tests
tests/ai/             Intentional failure explainer demo
generated-test-cases/ Gherkin scenarios generated from prompts
sample-output/        Example AI report artifacts
```

## Features Implemented

- Login with valid, invalid, locked, and temporary lockout behavior
- Forgot password success path
- Token-based auth and session expiry simulation
- Dashboard widgets for total, passed, and failed tests
- Recent executions table with status filtering and sorting
- Test case create, edit, and delete workflow from the dashboard UI
- Admin-only dashboard widget
- Responsive dashboard validation
- Test case CRUD API with 400, 401, 404, 429, and 500 coverage
- In-app AI failure analysis with local demo fallback when no LLM key is configured
- AI report history for recent failure analyses

## Test Coverage

- Login regression: 6 scenarios
- Dashboard regression: 9 scenarios
- REST API regression: 10 scenarios
- AI demo: 1 intentional failure for LLM-powered triage

Normal regression tests are run by `npm test`. The AI demo is kept separate because it intentionally fails to demonstrate failure analysis.

## AI Failure Explainer Agent

The reusable agent logic lives in `src/ai`, and the dashboard exposes the same idea through `/api/ai/analyze`. When the AI demo fails, it collects the test title, file, error, expected/actual values, page URL, page title, screenshot path, trace path, relevant test data, and timestamp. It then sends a structured prompt to Gemini or OpenAI and writes:

- `sample-output/ai-failure-report.json`
- `sample-output/ai-failure-report.md`

The live failure explainer includes a few production-style safeguards:

- Gemini model fallback from the configured model to lighter Flash models when a model is busy or quota-limited.
- Prompt and schema version metadata in every report.
- LLM response schema validation and normalization before writing artifacts.
- Model, latency, fallback, and attempt metadata for debugging AI reliability.

The dashboard AI panel runs in deterministic demo mode by default, so reviewers can see the feature immediately without making regression tests depend on provider availability. Set `AI_DASHBOARD_MODE=live` only when you explicitly want the dashboard panel to call the LLM. The isolated `npm run test:ai` demo still requires a real API key for live LLM output and intentionally fails to demonstrate failure triage.

## Prompt Engineering Approach

`prompts.md` records initial prompts, what was missing, improved prompts, and the final Gherkin conversion prompts for Login, Dashboard, REST API, and the Failure Explainer. The improved prompts add business rules, negative paths, stable automation expectations, and machine-readable AI output constraints.

## How to Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## How to Run UI Tests

```bash
npm run test:ui
```

## How to Run API Tests

```bash
npm run test:api
```

## How to Run AI Failure Explainer

Create `.env` from `.env.example` and add one provider:

```bash
LLM_PROVIDER=gemini
AI_DASHBOARD_MODE=demo
GEMINI_MODEL=gemini-flash-lite-latest
GEMINI_FALLBACK_MODELS=gemini-2.5-flash-lite,gemini-2.0-flash-lite
GEMINI_API_KEY=your_key_here
```

or:

```bash
LLM_PROVIDER=openai
OPENAI_API_KEY=your_key_here
```

Then run:

```bash
npm run test:ai
```

The AI demo intentionally expects `Total Test Cases` to be `999`, while the seeded app shows `12`. This failure is deliberate so the LLM has a concrete failure to explain.

## How to Record Demo Video

```bash
npm run demo:video
```

This records a browser walkthrough of login, dashboard metrics, filtering, sorting, test case CRUD, and the AI Failure Explainer panel. The mail-friendly MP4 is saved at:

- `sample-output/demo-videos/testflow-ai-demo.mp4`

## Sample AI Failure Report

Example artifacts are included:

- `sample-output/ai-failure-report.example.json`
- `sample-output/ai-failure-report.example.md`
- `sample-output/sample-test-summary.md`

Actual runtime reports are ignored by git so secrets and run-specific paths are not committed.

## CI/CD

`.github/workflows/playwright.yml` installs dependencies, installs Playwright browsers, runs `npm run test:ci`, and uploads the Playwright report. CI does not require any LLM API key.

## AI Usage Transparency

`ai-usage-log.md` explains every AI tool used, why it was used, what it produced, and what was manually reviewed. AI assisted with speed and structure; human review controlled assertions, architecture, scenario quality, and final acceptance.

## What I Would Build Next

With more time, I would extend this framework into a complete AI-native QA assistant with:

1. Self-healing locators.
2. Flaky test classification across multiple runs.
3. Jira/GitHub issue creation from AI failure reports.
4. Historical failure trend analysis.
5. Test impact analysis based on code changes.
6. Integration with a test management platform.
7. Visual regression testing.
8. Pull request quality gates.

## Final Notes

The first commit message should be:

```text
Initial Playwright AI SDET framework scaffold using Codex for structure planning
```

The project is intentionally small, but the ownership signals are real: clean locators, deterministic data, API and UI coverage, honest AI usage, environment-based secrets, and a real LLM call path.
