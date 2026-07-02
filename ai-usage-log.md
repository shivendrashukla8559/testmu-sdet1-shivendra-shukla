# AI Usage Log

| Tool Used | Purpose | Input Given | Output Produced | Human Review / Changes |
| --------- | ------- | ----------- | --------------- | ---------------------- |
| Codex | Project scaffolding | Challenge requirements, folder structure, app behavior, framework expectations | Express app, Playwright framework, AI explainer modules, docs, and sample artifacts | Reviewed architecture, kept implementation explainable for SDET-1, ensured no secrets or fake LLM responses were added |
| ChatGPT | Project planning | Request to design an AI-native QA challenge submission | Plan for app, tests, prompt artifacts, and failure analysis flow | Human decisions controlled final test scope, route design, assertions, and deliverable order |
| ChatGPT/Codex | Prompt design | Login, dashboard, API, and failure explainer requirements | Initial and improved prompts stored in `prompts.md` | Improved prompts to include missing negative paths, role behavior, schema checks, and JSON-only AI output |
| Codex | Playwright test generation | Required UI, API, and AI demo scenarios | Page Object Model tests, APIRequestContext tests, schema helper, intentional AI demo failure | Reviewed selectors, assertions, test independence, and separation of AI demo from normal regression |
| Codex | Debugging and refactoring | Verification results from local commands | Stability fixes, TypeScript adjustments, cleaner scripts and docs | Reviewed failures before adjusting code; assertions were not weakened to pass tests |
| Codex | AI integration hardening | Gemini model failures, quota/high-demand errors, and assessment goal to show deeper LLM understanding | Smart Gemini model fallback, prompt/schema version metadata, response schema validation, and richer AI report artifacts | Verified the live model with a tiny API call, kept secrets out of logs, and preserved the intentional AI demo failure |
| Gemini/OpenAI API | Runtime failure explanation | Structured Playwright failure context when an API key is provided | JSON report and markdown report in `sample-output` | Runtime integration is real and key-driven; example files are clearly labeled as examples |

AI helped accelerate scaffolding, scenario shaping, and implementation. Human review controlled the final framework structure, risk coverage, assertion quality, and the decision to keep the normal regression suite independent from the intentional AI demo failure.
