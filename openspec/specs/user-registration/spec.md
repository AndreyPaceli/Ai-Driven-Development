# user-registration Specification

## Purpose

Allow a new user to register with name, email and password, guaranteeing a unique email, validating input via shared Value Objects, encrypting the password, and persisting the `user` and `password` aggregates atomically — covering the domain use case, the public registration endpoint, the database seed, and the authentication form on the frontend.

## Requirements

### Requirement: Register a new user

The system SHALL allow a new user to register by providing a name, an email and a password. On success, the system SHALL create a `user` and a `password` and persist both atomically within a single transaction.

#### Scenario: Successful registration

- **WHEN** a registration request is received with a valid name, a not-yet-registered email and a strong password
- **THEN** the system creates the `user` and `password` entities, stores them in one transaction and returns a success result identifying the created user

#### Scenario: Atomic persistence

- **WHEN** persisting the `user` and `password` and any of the two writes fails
- **THEN** the transaction is rolled back and neither the `user` nor the `password` is persisted

### Requirement: Email must be unique

The system SHALL reject a registration whose email is already registered, and MUST NOT persist any data in that case.

#### Scenario: Email already registered

- **WHEN** a registration is requested with an email that already exists
- **THEN** the use case returns a failure result indicating the email is already in use and no `user` or `password` is created

### Requirement: Registration input validation

The system SHALL validate the registration input using the shared Value Objects before persisting: the name MUST be a valid person name, the email MUST be a valid email, and the password MUST satisfy the strong-password policy. Validation failures MUST stop the flow and return a failure result (no exception leaks from the domain).

#### Scenario: Invalid name

- **WHEN** a registration is requested with a name that fails `PersonName` validation
- **THEN** the use case returns a failure result and stops before any persistence

#### Scenario: Invalid email

- **WHEN** a registration is requested with an email that fails `Email` validation
- **THEN** the use case returns a failure result and stops before any persistence

#### Scenario: Weak password

- **WHEN** a registration is requested with a password that fails the strong-password policy
- **THEN** the use case returns a failure result and stops before encrypting or persisting

### Requirement: Passwords are stored encrypted

The system MUST NOT store passwords in plain text. The password value SHALL be encrypted via the `PasswordCryptoProvider` before being persisted, and the provider SHALL be able to compare a plain password against the stored hash.

#### Scenario: Password persisted as hash

- **WHEN** a user is registered
- **THEN** the persisted `password` value is a bcrypt hash (not the plain text) and comparing the original plain password against the stored hash returns true

### Requirement: Public registration endpoint

The backend SHALL expose a public (unauthenticated) endpoint on `auth.controller` that registers a user by instantiating the `CreateUserUseCase` with the Prisma repository implementations and the bcrypt crypto provider.

#### Scenario: Register without authentication

- **WHEN** a client sends a registration request to the public endpoint without an auth token
- **THEN** the request is accepted (not blocked by the auth guard) and a valid payload results in a created user

#### Scenario: Domain failure mapped to HTTP error

- **WHEN** the `CreateUserUseCase` returns a failure result (e.g. duplicated email or invalid input)
- **THEN** the controller maps it to an appropriate HTTP error response instead of a success

### Requirement: Seeded user base

The database seed SHALL populate the database with 80 users, each with the default password `#Senha123`, and the first user SHALL have the email `usuario@formacao.dev`.

#### Scenario: Seed populates the base

- **WHEN** the seed is executed against an empty database
- **THEN** 80 users exist, each with an encrypted `#Senha123` password, and a user with email `usuario@formacao.dev` is present

### Requirement: Authentication form on the join route

The frontend SHALL provide an `auth-form` component supporting both register and login flows, referenced by the `/join` route. It SHALL apply the necessary field validations, show a success toaster on a successful operation, and redirect to `/dashboard` on a correct login. API calls and state management SHALL live under `modules/auth/data`.

#### Scenario: Successful registration from the form

- **WHEN** the user submits the register flow with valid data
- **THEN** the client calls the registration API and, on success, a success toaster is shown

#### Scenario: Successful login redirects to dashboard

- **WHEN** the user completes the login flow correctly
- **THEN** the application redirects to `/dashboard`

#### Scenario: Client-side validation blocks invalid submit

- **WHEN** the user submits the form with invalid fields (e.g. malformed email or weak password)
- **THEN** the form shows validation errors and does not call the API
