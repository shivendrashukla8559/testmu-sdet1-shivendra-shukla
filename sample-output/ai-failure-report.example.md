# AI Failure Report Example

**Provider:** gemini

**Model:** gemini-flash-lite-latest

**Prompt Version:** failure-explainer-v2

**Schema Version:** ai-failure-report-schema-v1

**Schema Valid:** yes

**Failure Type:** test_script_issue

**Confidence:** high

**Recommended Owner:** qa

## Summary
Dashboard widget assertion failed due to a mismatch between expected value '999' and actual value '12'.

## Probable Root Cause
The test is asserting against a hardcoded value '999' that does not match the current state of the application data, which is returning '12'.

## Suggested Fix
Update the test expectation to match the current application state or implement dynamic data retrieval to ensure the test assertion aligns with the actual dashboard widget count.

## Evidence
- Expected value: '999'
- Received value: '12'
- Context note: Intentional failure used for demonstration purposes
