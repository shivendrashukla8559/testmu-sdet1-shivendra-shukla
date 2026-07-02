# prompts.md

This file stores the raw prompts used to design the regression test cases and AI Failure Explainer behavior for TestFlow Manager.

## Login Module

### Prompt 1 - Initial

Create regression test cases for a login page in a small test management application. Include valid login, invalid login, and forgot password.

### What did not work

The output was too generic and missed locked account handling, brute-force lockout after repeated invalid attempts, token/session behavior, and session expiry.

### Prompt 2 - Improved

Create detailed regression test cases for a TestFlow Manager login module. The app has users admin@testflow.ai/Admin@123, qa@testflow.ai/Qa@123, and locked@testflow.ai/Locked@123. Valid login returns a token and redirects to dashboard. Invalid credentials show an error. Locked users cannot log in. After 3 invalid attempts for the same email, the account is temporarily locked. Forgot password succeeds for a valid email. A test mechanism can expire the session, and expired sessions should redirect to login or show a session expired message. Include expected results and stable automation notes.

### Prompt 3 - Convert to Gherkin

Convert the improved TestFlow Manager login regression scenarios into Gherkin feature format. Use concise Given/When/Then steps, include a Background for reset test data, and keep the scenarios automation-ready for Playwright.

### Final generated format

The final scenarios are stored in `generated-test-cases/login-test-cases.feature`.

## Dashboard Module

### Prompt 1 - Initial

Generate dashboard test cases for a QA dashboard with widgets and a table.

### What did not work

The first output only covered widget visibility and did not validate counts against API data, filtering, sorting, role-based admin visibility, or responsive behavior.

### Prompt 2 - Improved

Create detailed regression test cases for a TestFlow Manager dashboard. Dashboard should show Total Test Cases, Passed Tests, Failed Tests, a Recent Executions table, filter by status, sort by priority or created date, an admin-only widget visible only for admin, hidden for QA, and responsive layout for desktop and mobile. Include API-backed count validation and automation-friendly expected results.

### Prompt 3 - Convert to Gherkin

Convert the improved dashboard regression scenarios into Gherkin format. Include role-specific scenarios for admin and QA users, data-backed count validation, filter validation, sorting validation, and a mobile viewport scenario.

### Final generated format

The final scenarios are stored in `generated-test-cases/dashboard-test-cases.feature`.

## REST API Module

### Prompt 1 - Initial

Write API test cases for test case CRUD endpoints.

### What did not work

The first output was missing negative API coverage such as 401, 400, 404, 429, and 500 responses. It also did not include schema validation or auth token behavior.

### Prompt 2 - Improved

Create REST API regression scenarios for a Node.js Express TestFlow Manager API. Endpoints include login, session, dashboard, and CRUD for /api/testcases. Test cases contain id, title, module, priority, status, createdBy, createdAt. Supported priorities are P0, P1, P2, P3 and statuses are passed, failed, blocked, not_run. Include auth token validation, create, read, update, delete, 400 validation errors, 401 unauthorized errors, 404 missing record, 429 rate limit simulation, 500 server error simulation, and response schema validation.

### Prompt 3 - Convert to Gherkin

Convert the improved REST API regression scenarios into Gherkin feature format. Keep the scenarios implementation-ready for Playwright APIRequestContext tests and include expected response statuses.

### Final generated format

The final scenarios are stored in `generated-test-cases/api-test-cases.feature`.

## LLM Failure Explainer Prompt

### Prompt used by the runtime agent

You are an AI Failure Explainer Agent for a Playwright TypeScript regression framework.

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
- Keep the response concise enough to paste into a defect triage comment.

### What did not work

A generic prompt produced prose summaries instead of machine-readable output. It also mixed root cause, evidence, and ownership into one paragraph, which made it harder to use in CI or defect creation.

### Improved prompt decision

The runtime prompt now demands JSON only, enumerates allowed categories, includes structured failure context, and asks the model to identify owner and confidence. This keeps the output useful for triage and future integrations.
