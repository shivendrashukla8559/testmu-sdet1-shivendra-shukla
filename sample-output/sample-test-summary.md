# Sample Test Summary

Normal regression suites are expected to pass:

- UI login regression: 6 tests
- UI dashboard regression: 9 tests
- REST API regression: 10 tests

The full local `npm test` command runs those scenarios across the configured desktop and mobile projects where applicable. The latest verification completed with 34 passing tests.

The AI demo suite contains one intentional failure:

- `tests/ai/failure-explainer-demo.spec.ts`

When `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured, the failing AI demo sends structured failure context to the selected provider and writes:

- `sample-output/ai-failure-report.json`
- `sample-output/ai-failure-report.md`

Without an API key, the demo still fails intentionally but prints a clear setup message instead of fabricating an AI response.
