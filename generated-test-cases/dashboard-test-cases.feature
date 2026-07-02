Feature: Dashboard module regression coverage
  As a QA team member
  I want dashboard metrics, filters, and role-based widgets
  So that I can quickly understand regression health

  Background:
    Given TestFlow Manager test data has been reset
    And a user is authenticated

  Scenario: Dashboard widgets load after login
    When the user opens the dashboard
    Then total test cases should be visible
    And passed tests should be visible
    And failed tests should be visible

  Scenario: Dashboard counts match API data
    Given the dashboard API returns test case totals
    When the dashboard is loaded
    Then the total widget should match the API total
    And the passed widget should match the API passed count
    And the failed widget should match the API failed count

  Scenario: Recent executions can be filtered by failed status
    Given the dashboard contains executions with multiple statuses
    When the user filters by "failed"
    Then every visible execution row should have failed status

  Scenario: Test cases can be sorted by priority
    Given the dashboard contains P0 through P3 test cases
    When the user sorts by priority
    Then the visible rows should be ordered from P0 to P3

  Scenario: Admin user sees admin-only widget
    Given an admin user is authenticated
    When the dashboard is loaded
    Then the admin risk review widget should be visible

  Scenario: QA user does not see admin-only widget
    Given a QA user is authenticated
    When the dashboard is loaded
    Then the admin risk review widget should be hidden

  Scenario: Dashboard renders on mobile viewport
    Given the browser viewport is mobile sized
    When the admin user opens the dashboard
    Then the widgets, filters, and recent executions table should remain visible
