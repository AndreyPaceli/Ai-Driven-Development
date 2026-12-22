# auth-login Specification

## Purpose

Allow a registered user to authenticate with email and password, issuing a signed JWT on success without revealing whether the email or the password was wrong — covering the domain authenticate use case, the public login endpoint, and the frontend session (persisted across reload, protecting private routes, reflected in the header, and usable by protected feature endpoints).

## Requirements

### Requirement: Authenticate with email and password

A registered user SHALL be able to authenticate by providing their email and password. On success, the system SHALL return the authenticated user's data (id, name, email, avatarUrl) and a signed JWT, and MUST NOT return the password or its hash.

#### Scenario: Successful authentication

- **WHEN** a login request is received with an email that exists and the correct password
- **THEN** the system returns the user's data and a valid JWT

### Requirement: Invalid credentials do not reveal which field is wrong

The system SHALL reject authentication for a non-existent email and for a wrong password with the same generic failure, so a client cannot distinguish "email not found" from "wrong password".

#### Scenario: Email does not exist

- **WHEN** a login request is received with an email that is not registered
- **THEN** the use case returns a generic invalid-credentials failure and no token is issued

#### Scenario: Wrong password

- **WHEN** a login request is received with a registered email and an incorrect password
- **THEN** the use case returns the same generic invalid-credentials failure and no token is issued

### Requirement: Public login endpoint issues a JWT

The backend SHALL expose a public (unauthenticated) endpoint on `auth.controller` that authenticates a user and, on success, issues a JWT signed with the application's secret, using the same payload shape already consumed by the JWT strategy (subject, name, email).

#### Scenario: Login without a prior token

- **WHEN** a client sends a login request to the public endpoint without an existing token
- **THEN** the request is accepted (not blocked by the auth guard) and a valid payload results in an issued JWT

#### Scenario: Invalid credentials mapped to HTTP error

- **WHEN** the authenticate use case returns a failure result
- **THEN** the controller maps it to an appropriate HTTP error response instead of a success, and no JWT is issued

### Requirement: Frontend session persists across reload

The frontend SHALL persist the authenticated session (token and user data) so that it survives a full page reload, and SHALL initialize this state synchronously (not via an effect) so that a protected page never renders a logged-out state before the existing session is read.

#### Scenario: Session survives reload

- **WHEN** an authenticated user reloads a private page
- **THEN** the application still recognizes the user as authenticated without an intermediate redirect to the login route

#### Scenario: Successful login stores the session

- **WHEN** the user submits valid login credentials
- **THEN** the client calls the login API, stores the returned token and user data, shows a success toaster, and redirects to `/dashboard`

#### Scenario: Failed login shows an error and does not store a session

- **WHEN** the user submits invalid login credentials
- **THEN** the client shows an error message covering both "email or password incorrect" and does not store any session data

### Requirement: Private routes require an authenticated session

The frontend SHALL prevent access to routes under the private route group when there is no authenticated session, redirecting to the `/join` route.

#### Scenario: Unauthenticated access redirects to join

- **WHEN** a user with no stored session navigates to a private route
- **THEN** the application redirects to `/join`

#### Scenario: Authenticated access is allowed

- **WHEN** a user with a valid stored session navigates to a private route
- **THEN** the private page renders normally, without redirecting

### Requirement: Header reflects the logged-in user and logout clears the session

The application header SHALL display the authenticated user's name (and avatar, when available) sourced from the session. Triggering logout SHALL clear the stored session and prevent further access to private routes until a new login succeeds.

#### Scenario: Header shows the logged-in user

- **WHEN** an authenticated user views any private page
- **THEN** the header displays that user's name (and avatar, if present) instead of placeholder data

#### Scenario: Logout clears the session

- **WHEN** an authenticated user triggers logout
- **THEN** the stored session is cleared and a subsequent navigation to a private route redirects to `/join`

### Requirement: Protected feature endpoints become usable after login

Once a session exists, requests made by the frontend to JWT-protected endpoints (e.g. the account management endpoints) SHALL include the session's token, allowing those endpoints to be used without a manual workaround.

#### Scenario: Accounts page works after login

- **WHEN** an authenticated user (with a valid session) navigates to the accounts page
- **THEN** the account list request includes the session's token and does not show the "not authenticated" error caused by a missing token
