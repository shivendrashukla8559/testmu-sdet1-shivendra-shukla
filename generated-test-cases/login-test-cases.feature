Feature: Login module regression coverage
  As a TestFlow Manager user
  I want secure and clear authentication behavior
  So that only valid users can access the dashboard

  Background:
    Given TestFlow Manager test data has been reset

  Scenario: Valid admin user logs in successfully
    Given the admin user is on the login page
    When the admin submits valid credentials
    Then the user should be redirected to the dashboard
    And the dashboard widgets should be visible
    And the admin-only widget should be visible

  Scenario: Invalid credentials are rejected
    Given a user is on the login page
    When the user submits an unknown email and password
    Then an invalid credentials error should be displayed
    And the user should remain on the login page

  Scenario: Forgot password succeeds for a valid email
    Given a user is on the forgot password page
    When the user submits "admin@testflow.ai"
    Then a password reset success message should be displayed

  Scenario: Locked account cannot log in
    Given the locked user is on the login page
    When the locked user submits valid locked-account credentials
    Then an account locked error should be displayed
    And dashboard access should not be granted

  Scenario: Account is temporarily locked after repeated invalid attempts
    Given the QA user is on the login page
    When the QA user submits an incorrect password three times
    And the QA user then submits the correct password
    Then a temporary lockout error should be displayed

  Scenario: Expired session redirects to login
    Given the admin user is logged in
    When the session expiry test action is triggered
    Then the user should be redirected to the login page
    And a session expired message should be displayed
