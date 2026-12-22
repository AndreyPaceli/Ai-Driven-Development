## MODIFIED Requirements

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
