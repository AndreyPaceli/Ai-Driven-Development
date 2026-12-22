# account-management Specification

## Purpose

Allow an authenticated user to manage their financial accounts — creating, updating, listing and permanently deleting them — while enforcing a unique account name per user, validating input through shared Value Objects, and scoping every operation to the owner extracted from the authenticated JWT. Accounts can be toggled between active and inactive through the regular update flow without being removed, and a separate, explicit action allows irreversible deletion. Covers the domain use cases, the JWT-protected REST endpoints on `account.controller`, the database seed of example accounts, and the accounts list/form page on the frontend.

## Requirements

### Requirement: Create a new account

An authenticated user SHALL be able to create a financial account by providing a name, a type, and optional description, account number, agency, financial institution, color and icon. On success, the system SHALL persist a new `account` owned by the authenticated user, active by default.

#### Scenario: Successful account creation

- **WHEN** an authenticated user submits a creation request with a valid name and a valid `AccountType`
- **THEN** the system creates the `account` entity with `isActive = true`, associates it with the authenticated user's id and persists it

#### Scenario: Account id is never taken from the request payload

- **WHEN** a creation request is received (with or without an `id` in the payload)
- **THEN** the system ignores any client-provided id and generates a new id for the account

### Requirement: Account name must be unique per user

The system SHALL reject creating or updating an account whose name already exists for another active account of the same user, and MUST NOT persist any data in that case.

#### Scenario: Duplicate name on creation

- **WHEN** a user creates an account whose name matches an existing account of the same user
- **THEN** the use case returns a failure result indicating the duplicated name and no account is created

#### Scenario: Duplicate name on update

- **WHEN** a user updates an account's name to match a different existing account of the same user
- **THEN** the use case returns a failure result indicating the duplicated name and the update is not persisted

### Requirement: Account input validation

The system SHALL validate account input using shared Value Objects before persisting: `name` MUST be non-empty text within the allowed length range, `description` (when provided) MUST satisfy the shared description length policy, and `color` (when provided) MUST be a valid hexadecimal color. Validation failures MUST stop the flow and return a failure result (no exception leaks from the domain).

#### Scenario: Invalid name

- **WHEN** an account is submitted with a name that fails validation (empty or too long)
- **THEN** the use case returns a failure result and stops before any persistence

#### Scenario: Invalid color

- **WHEN** an account is submitted with a `color` that is not a valid hexadecimal value
- **THEN** the use case returns a failure result and stops before any persistence

### Requirement: Update an existing account

An authenticated user SHALL be able to update the attributes of an account they own, identified by id. The system SHALL determine the create-vs-update flow by checking whether an account already exists for the given id.

#### Scenario: Successful update

- **WHEN** an authenticated user updates an existing account they own with valid data
- **THEN** the system applies the changes to the `account` entity and persists it

#### Scenario: Update targets a non-existent account

- **WHEN** an update is requested for an id that does not correspond to any existing account
- **THEN** the use case returns a failure result indicating the account was not found and nothing is persisted

### Requirement: Accounts are scoped to their owner

The system MUST prevent a user from reading, updating or deleting an account that belongs to a different user. The `userId` used for every account operation SHALL be extracted from the authenticated JWT, never from the request body.

#### Scenario: Update another user's account

- **WHEN** an authenticated user attempts to update an account owned by a different user
- **THEN** the use case returns a failure result indicating the operation is not authorized and no change is persisted

#### Scenario: Delete another user's account

- **WHEN** an authenticated user attempts to delete an account owned by a different user
- **THEN** the use case returns a failure result indicating the operation is not authorized and the account remains unchanged and persisted

#### Scenario: List only returns the authenticated user's accounts

- **WHEN** an authenticated user requests their account list
- **THEN** the system returns only accounts whose owner matches the authenticated user's id

### Requirement: List accounts of the authenticated user

The system SHALL allow an authenticated user to list their accounts in a paginated way, including both active and inactive ones, showing name, type, financial institution, color and icon. The list endpoint SHALL accept `page` (default `1`, minimum `1`) and `pageSize` (default `20`, minimum `1`, maximum `50`) parameters and SHALL return a paginated result containing the page's accounts (`data`) together with pagination metadata (`meta`: `page`, `pageSize`, `total`, `totalPages`).

#### Scenario: List includes active and inactive accounts

- **WHEN** an authenticated user with both active and inactive accounts requests their account list
- **THEN** the response includes both active and inactive accounts belonging to that user, within the requested page

#### Scenario: Default pagination is applied when not specified

- **WHEN** an authenticated user requests their account list without providing `page` or `pageSize`
- **THEN** the system returns the first page (`page = 1`) with up to 20 accounts (`pageSize = 20`)

#### Scenario: Requesting a page beyond the last one

- **WHEN** an authenticated user requests a `page` number greater than the total number of pages available
- **THEN** the system returns an empty `data` list along with correct pagination metadata (`total` and `totalPages` reflecting the full account count)

#### Scenario: pageSize above the maximum is rejected

- **WHEN** an authenticated user requests their account list with `pageSize` greater than 50
- **THEN** the system rejects the request with a validation error and does not return any account data

### Requirement: Toggle account active status

An authenticated user SHALL be able to mark an account they own as active or inactive through the regular update flow (`isActive`), without removing the record. This is the mechanism for hiding an account from active use while preserving its history — distinct from permanently deleting it.

#### Scenario: Successful deactivation via update

- **WHEN** an authenticated user updates an account they own with `isActive = false`
- **THEN** the system sets `isActive` to `false` for that account and the account continues to exist in storage

#### Scenario: Successful reactivation via update

- **WHEN** an authenticated user updates a previously deactivated account they own with `isActive = true`
- **THEN** the system sets `isActive` back to `true` for that account

### Requirement: Delete an account (permanent removal)

An authenticated user SHALL be able to permanently delete an account they own. Deletion MUST be physical: the system SHALL remove the account record entirely and irreversibly. This is independent of the account's active status — both active and inactive accounts can be deleted.

#### Scenario: Successful deletion

- **WHEN** an authenticated user deletes an account they own
- **THEN** the system permanently removes that account record and it no longer appears in subsequent list requests

#### Scenario: Delete a non-existent account

- **WHEN** a deletion is requested for an id that does not correspond to any existing account
- **THEN** the use case returns a failure result indicating the account was not found

### Requirement: Protected account endpoints

The backend SHALL expose four JWT-protected endpoints on `account.controller`: create (`POST /accounts`), list (`GET /accounts`), update (`PUT /accounts/:id`) and permanently delete (`DELETE /accounts/:id`). The list endpoint SHALL accept `page`/`pageSize` query string parameters as described in "List accounts of the authenticated user". Domain and validation failures SHALL be mapped to appropriate HTTP error responses.

#### Scenario: Request without authentication is rejected

- **WHEN** a client calls any of the four account endpoints without a valid JWT
- **THEN** the request is rejected before reaching the use case or query

#### Scenario: Domain failure mapped to HTTP error

- **WHEN** a use case returns a failure result (e.g. duplicated name, not found, or unauthorized ownership)
- **THEN** the controller maps it to an appropriate HTTP error response instead of a success

#### Scenario: pageSize above the maximum returns a 400 response

- **WHEN** a client calls `GET /accounts` with `pageSize` greater than 50
- **THEN** the controller responds with `400 Bad Request` before calling the query

### Requirement: Seeded account base

The database seed SHALL populate at least 5 example accounts linked to the user `usuario@formacao.dev`, covering the different `AccountType` values.

#### Scenario: Seed populates example accounts

- **WHEN** the seed is executed against a database that already has the seeded user base
- **THEN** at least 5 accounts exist, linked to `usuario@formacao.dev`, distributed across different `AccountType` values

### Requirement: Account list and form on the frontend

The frontend SHALL provide a paginated accounts list page at route `/accounts` displaying name, type, financial institution, color and icon, using the shared `PaginationControls` component to navigate between pages, and an account form component supporting both create and edit flows without using a modal dialog. The `isActive` field SHALL only be shown in the edit flow, as a way to toggle an account's active status without deleting it. On successful create, update or delete operations, the system SHALL show a success toaster and refresh the current page of the account list, adjusting to a valid page if the current one no longer exists (e.g. deleting the last item of a page beyond the first). Deleting an account is a permanent, irreversible action and SHALL require explicit confirmation through the shared `delete-confirmation-dialog` component before the delete API is called. The delete action SHALL be available for both active and inactive accounts.

#### Scenario: Successful creation from the form

- **WHEN** the user submits the create flow with valid data
- **THEN** the client calls the creation API, shows a success toaster, and the current page of the account list is refreshed

#### Scenario: Successful edit from the form

- **WHEN** the user submits the edit flow with valid data for an existing account
- **THEN** the client calls the update API, shows a success toaster, and the current page of the account list is refreshed

#### Scenario: Deletion requires confirmation

- **WHEN** the user triggers the delete action for an account from the list
- **THEN** the `delete-confirmation-dialog` opens identifying the selected account and the delete API is NOT called yet

#### Scenario: Successful deletion after confirmation

- **WHEN** the user confirms the deletion in the `delete-confirmation-dialog` (typing the required confirmation word)
- **THEN** the client calls the delete API, closes the dialog, shows a success toaster, and the account list is refreshed

#### Scenario: Deletion cancelled

- **WHEN** the user closes or cancels the `delete-confirmation-dialog` without confirming
- **THEN** the delete API is not called and the account remains unchanged in the list

#### Scenario: Delete action available regardless of active status

- **WHEN** the user views the account list
- **THEN** both active and inactive accounts show a delete action

#### Scenario: Client-side validation blocks invalid submit

- **WHEN** the user submits the form with invalid fields (e.g. empty name or invalid color)
- **THEN** the form shows validation errors and does not call the API

#### Scenario: Create flow hides the active toggle

- **WHEN** the user opens the form in the create flow
- **THEN** the `isActive` field is not shown

#### Scenario: Navigating between pages

- **WHEN** the user clicks a different page on `PaginationControls` in the accounts list
- **THEN** the client fetches that page of accounts and updates the list without a full page reload

#### Scenario: Deleting the last item of a page adjusts the current page

- **WHEN** the user deletes the only account shown on a page that is not the first one
- **THEN** after confirmation the list navigates back to the previous page and refreshes it
