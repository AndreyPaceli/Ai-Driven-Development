# card-management Specification

## Purpose

Allow an authenticated user to manage their credit cards — creating, updating, listing (paginated) and permanently deleting them — while enforcing a unique card name per user, validating input through shared Value Objects, and scoping every operation to the owner extracted from the authenticated JWT. Credit cards can be toggled between active and inactive through the regular update flow without being removed, and a separate, explicit action allows irreversible deletion. Covers the domain use cases, the JWT-protected REST endpoints on `credit-card.controller`, the database seed of example credit cards, and the paginated credit cards list/form page on the frontend.

## Requirements

### Requirement: Create a new credit card

An authenticated user SHALL be able to create a credit card by providing a name, a brand, and optional description, last four digits, closing day, due day, limit, color and icon. On success, the system SHALL persist a new `CreditCard` owned by the authenticated user, active by default.

#### Scenario: Successful credit card creation

- **WHEN** an authenticated user submits a creation request with a valid name, a valid `CreditCardBrand`, and valid closing/due days
- **THEN** the system creates the `CreditCard` entity with `isActive = true`, associates it with the authenticated user's id and persists it

#### Scenario: Credit card id is never taken from the request payload

- **WHEN** a creation request is received (with or without an `id` in the payload)
- **THEN** the system ignores any client-provided id and generates a new id for the credit card

### Requirement: Credit card name must be unique per user

The system SHALL reject creating or updating a credit card whose name already exists for another credit card of the same user, and MUST NOT persist any data in that case.

#### Scenario: Duplicate name on creation

- **WHEN** a user creates a credit card whose name matches an existing credit card of the same user
- **THEN** the use case returns a failure result indicating the duplicated name and no credit card is created

#### Scenario: Duplicate name on update

- **WHEN** a user updates a credit card's name to match a different existing credit card of the same user
- **THEN** the use case returns a failure result indicating the duplicated name and the update is not persisted

### Requirement: Credit card input validation

The system SHALL validate credit card input using shared Value Objects before persisting: `name` MUST be non-empty text within the allowed length range, `description` (when provided) MUST satisfy the shared description length policy, `color` (when provided) MUST be a valid hexadecimal color, `closingDay` and `dueDay` MUST each be an integer between 1 and 31, and `lastFourDigits` (when provided) MUST be exactly 4 numeric digits. Validation failures MUST stop the flow and return a failure result (no exception leaks from the domain).

#### Scenario: Invalid name

- **WHEN** a credit card is submitted with a name that fails validation (empty or too long)
- **THEN** the use case returns a failure result and stops before any persistence

#### Scenario: Invalid closing or due day

- **WHEN** a credit card is submitted with `closingDay` or `dueDay` outside the 1–31 range
- **THEN** the use case returns a failure result and stops before any persistence

#### Scenario: Invalid last four digits

- **WHEN** a credit card is submitted with `lastFourDigits` that is not exactly 4 numeric digits
- **THEN** the use case returns a failure result and stops before any persistence

#### Scenario: Invalid color

- **WHEN** a credit card is submitted with a `color` that is not a valid hexadecimal value
- **THEN** the use case returns a failure result and stops before any persistence

### Requirement: Update an existing credit card

An authenticated user SHALL be able to update the attributes of a credit card they own, identified by id, including toggling `isActive` to deactivate or reactivate it without deleting it. The system SHALL determine the create-vs-update flow by checking whether a credit card already exists for the given id.

#### Scenario: Successful update

- **WHEN** an authenticated user updates an existing credit card they own with valid data
- **THEN** the system applies the changes to the `CreditCard` entity and persists it

#### Scenario: Successful deactivation via update

- **WHEN** an authenticated user updates a credit card they own with `isActive = false`
- **THEN** the system sets `isActive` to `false` for that credit card without removing the record

#### Scenario: Successful reactivation via update

- **WHEN** an authenticated user updates a previously deactivated credit card they own with `isActive = true`
- **THEN** the system sets `isActive` back to `true` for that credit card

#### Scenario: Update targets a non-existent credit card

- **WHEN** an update is requested for an id that does not correspond to any existing credit card
- **THEN** the use case returns a failure result indicating the credit card was not found and nothing is persisted

### Requirement: Credit cards are scoped to their owner

The system MUST prevent a user from reading, updating or deleting a credit card that belongs to a different user. The `userId` used for every credit card operation SHALL be extracted from the authenticated JWT, never from the request body.

#### Scenario: Update another user's credit card

- **WHEN** an authenticated user attempts to update a credit card owned by a different user
- **THEN** the use case returns a failure result indicating the operation is not authorized and no change is persisted

#### Scenario: Delete another user's credit card

- **WHEN** an authenticated user attempts to delete a credit card owned by a different user
- **THEN** the use case returns a failure result indicating the operation is not authorized and the credit card remains unchanged and persisted

#### Scenario: List only returns the authenticated user's credit cards

- **WHEN** an authenticated user requests their credit card list
- **THEN** the system returns only credit cards whose owner matches the authenticated user's id

### Requirement: List credit cards of the authenticated user (paginated)

The system SHALL allow an authenticated user to list their credit cards in a paginated way, including both active and inactive ones, showing name, brand, last four digits, limit, color and icon. `FindCreditCardsByUserIdQuery` SHALL accept a page and a page size and SHALL return the page of results together with pagination metadata (current page, page size, total item count and total page count).

#### Scenario: List includes active and inactive credit cards

- **WHEN** an authenticated user with both active and inactive credit cards requests a page of their credit card list
- **THEN** the response includes both active and inactive credit cards belonging to that user, limited to the requested page

#### Scenario: Pagination metadata reflects the full result set

- **WHEN** an authenticated user with more credit cards than the requested page size requests a page of their credit card list
- **THEN** the response's pagination metadata reports the correct total item count and total page count across all of that user's credit cards, not just the returned page

#### Scenario: Requesting a page beyond the last one returns an empty page

- **WHEN** an authenticated user requests a page number greater than the total number of pages available
- **THEN** the system returns an empty list of credit cards along with pagination metadata reflecting the actual totals

### Requirement: Credit card page size is capped at 50

The API SHALL reject a list request whose requested page size exceeds 50 items, to prevent unbounded or excessively large pages. When no page size is provided, the API SHALL apply a sensible default within this limit.

#### Scenario: Page size within the limit is accepted

- **WHEN** an authenticated user requests their credit card list with a page size of 50 or less
- **THEN** the request succeeds and returns at most that many items

#### Scenario: Page size above the limit is rejected

- **WHEN** an authenticated user requests their credit card list with a page size greater than 50
- **THEN** the API rejects the request with a validation error and does not execute the query

#### Scenario: Missing page size uses the default

- **WHEN** an authenticated user requests their credit card list without specifying a page size
- **THEN** the API applies its default page size (within the 50-item cap) instead of returning an unbounded list

### Requirement: Delete a credit card (permanent removal)

An authenticated user SHALL be able to permanently delete a credit card they own. Deletion MUST be physical: the system SHALL remove the credit card record entirely and irreversibly. This is independent of the credit card's active status — both active and inactive credit cards can be deleted.

#### Scenario: Successful deletion

- **WHEN** an authenticated user deletes a credit card they own
- **THEN** the system permanently removes that credit card record and it no longer appears in subsequent list requests

#### Scenario: Delete a non-existent credit card

- **WHEN** a deletion is requested for an id that does not correspond to any existing credit card
- **THEN** the use case returns a failure result indicating the credit card was not found

### Requirement: Protected credit card endpoints

The backend SHALL expose four JWT-protected endpoints on `credit-card.controller`: create (`POST /credit-cards`), list (`GET /credit-cards`), update (`PUT /credit-cards/:id`) and permanently delete (`DELETE /credit-cards/:id`). Domain failures SHALL be mapped to appropriate HTTP error responses.

#### Scenario: Request without authentication is rejected

- **WHEN** a client calls any of the four credit card endpoints without a valid JWT
- **THEN** the request is rejected before reaching the use case or query

#### Scenario: Domain failure mapped to HTTP error

- **WHEN** a use case returns a failure result (e.g. duplicated name, not found, or unauthorized ownership)
- **THEN** the controller maps it to an appropriate HTTP error response instead of a success

#### Scenario: Update of a non-existent credit card returns not found

- **WHEN** a `PUT` request targets an id that does not correspond to any existing credit card
- **THEN** the controller responds with a not-found error instead of creating a new record at that id

### Requirement: Seeded credit card base

The database seed SHALL populate at least 5 example credit cards linked to the user `usuario@formacao.dev`, covering multiple `CreditCardBrand` values.

#### Scenario: Seed populates example credit cards

- **WHEN** the seed is executed against a database that already has the seeded user base
- **THEN** at least 5 credit cards exist, linked to `usuario@formacao.dev`, distributed across multiple `CreditCardBrand` values

### Requirement: Credit card list and form on the frontend

The frontend SHALL provide a credit cards list page at route `/credit-cards` displaying name, brand, last four digits, limit, color and icon, paginated using the shared `pagination-controls` component, and a credit card form component supporting both create and edit flows without using a modal dialog. The `isActive` field SHALL only be shown in the edit flow, as a way to toggle a credit card's active status without deleting it. On successful create, update or delete operations, the system SHALL show a success toaster and refresh the current page of the credit card list. Deleting a credit card is a permanent, irreversible action and SHALL require explicit confirmation through the shared `delete-confirmation-dialog` component before the delete API is called. The delete action SHALL be available for both active and inactive credit cards.

#### Scenario: Successful creation from the form

- **WHEN** the user submits the create flow with valid data
- **THEN** the client calls the creation API, shows a success toaster, and the credit card list is refreshed

#### Scenario: Navigating between pages

- **WHEN** the user interacts with the `pagination-controls` component to go to a different page
- **THEN** the client requests that page from the API and the list updates to show its credit cards

#### Scenario: List refresh after a mutation keeps pagination consistent

- **WHEN** the user creates, edits, or deletes a credit card while viewing a page of the list
- **THEN** the client refetches the list using the current page parameters, adjusting back to a valid page if the current page no longer exists (e.g. after deleting the last item on the last page)

#### Scenario: Successful edit from the form

- **WHEN** the user submits the edit flow with valid data for an existing credit card
- **THEN** the client calls the update API, shows a success toaster, and the credit card list is refreshed

#### Scenario: Deletion requires confirmation

- **WHEN** the user triggers the delete action for a credit card from the list
- **THEN** the `delete-confirmation-dialog` opens identifying the selected credit card and the delete API is NOT called yet

#### Scenario: Successful deletion after confirmation

- **WHEN** the user confirms the deletion in the `delete-confirmation-dialog` (typing the required confirmation word)
- **THEN** the client calls the delete API, closes the dialog, shows a success toaster, and the credit card list is refreshed

#### Scenario: Deletion cancelled

- **WHEN** the user closes or cancels the `delete-confirmation-dialog` without confirming
- **THEN** the delete API is not called and the credit card remains unchanged in the list

#### Scenario: Client-side validation blocks invalid submit

- **WHEN** the user submits the form with invalid fields (e.g. empty name, invalid color, or an out-of-range closing/due day)
- **THEN** the form shows validation errors and does not call the API

#### Scenario: Create flow hides the active toggle

- **WHEN** the user opens the form in the create flow
- **THEN** the `isActive` field is not shown

### Requirement: Credit cards entry in the registrations menu

The frontend navigation menu SHALL include an entry for credit cards (`/credit-cards`) inside the same "Cadastros" section already used for accounts.

#### Scenario: Menu shows the credit cards entry

- **WHEN** an authenticated user views the private area
- **THEN** the sidebar menu shows a "Cartões" entry under the "Cadastros" section, linking to `/credit-cards`
