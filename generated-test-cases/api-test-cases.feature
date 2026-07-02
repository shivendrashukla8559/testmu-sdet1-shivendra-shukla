Feature: REST API regression coverage
  As an automation engineer
  I want reliable API test case management endpoints
  So that UI and API regression workflows can share validated backend behavior

  Background:
    Given TestFlow Manager test data has been reset

  Scenario: Missing auth token is rejected
    When a client requests GET "/api/testcases" without a token
    Then the response status should be 401

  Scenario: Valid token can fetch test cases
    Given a client has a valid admin token
    When the client requests GET "/api/testcases"
    Then the response status should be 200
    And the response should include test case records

  Scenario: Valid payload creates a test case
    Given a client has a valid admin token
    When the client creates a test case with title, module, priority, and status
    Then the response status should be 201
    And the response should match the test case schema

  Scenario: Invalid payload returns validation error
    Given a client has a valid admin token
    When the client creates a test case with missing module and invalid priority
    Then the response status should be 400
    And validation errors should be returned

  Scenario: Existing test case can be updated
    Given a client has created a test case
    When the client updates the test case status to "passed"
    Then the response status should be 200
    And the returned status should be "passed"

  Scenario: Existing test case can be deleted
    Given a client has created a test case
    When the client deletes the test case
    Then the response status should be 204

  Scenario: Missing test case returns 404
    Given a client has a valid admin token
    When the client requests GET "/api/testcases/TC-MISSING"
    Then the response status should be 404

  Scenario: Test case response schema is valid
    Given a client has a valid admin token
    When the client requests GET "/api/testcases/TC-001"
    Then the response should contain id, title, module, priority, status, createdBy, and createdAt

  Scenario: Rate limit simulation returns 429
    Given a client has a valid admin token
    When the client requests GET "/api/testcases?rateLimit=true"
    Then the response status should be 429

  Scenario: Server error simulation returns 500
    Given a client has a valid admin token
    When the client requests GET "/api/testcases?fail=true"
    Then the response status should be 500
