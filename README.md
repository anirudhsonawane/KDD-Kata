# Ticketly

A full-stack Event Ticket Booking System developed for the Incubyte Software Craftsperson Apprenticeship Assessment.

Ticketly provides authenticated event discovery, administrative event management, transactional ticket booking, personalized booking history and secure booking cancellation.

The project follows an incremental Test-Driven Development (TDD) approach, emphasizing software craftsmanship, maintainability, security, correctness and transactional data consistency.

---

## Current Project Status

| Metric                         | Status                    |
| ------------------------------ | ------------------------- |
| Current milestone              | Phase 07                  |
| Backend implementation         | Complete through Phase 07 |
| Database and integration tests | 20/20                     |
| API and business policy tests  | 51/51                     |
| Total passing tests            | 71/71                     |
| Test pass rate                 | 100%                      |
| TypeScript verification        | Passed                    |
| Backend production build       | Passed                    |
| Frontend implementation        | Pending                   |
| Development methodology        | TDD                       |

---

## Development Roadmap

- [x] Phase 01 — Development environment
- [x] Phase 02 — Database schema and migrations
- [x] Phase 03 — Authentication and authorization
- [x] Phase 04 — Event CRUD operations
- [x] Phase 05 — Event search and filtering
- [x] Phase 06 — Transactional ticket booking
- [x] Phase 07 — Booking history and cancellation
- [ ] Phase 08 — Customer interface
- [ ] Phase 09 — Administrator interface
- [ ] Phase 10 — Integration and system testing
- [ ] Phase 11 — Documentation and screenshots
- [ ] Phase 12 — Final assessment submission

The backend functionality is implemented through Phase 07.

The frontend currently contains the initial development scaffold.

---

## Features

### Authentication and Authorization

- Customer registration
- Customer login
- Secure password hashing
- JWT-based authentication
- Customer and administrator roles
- Database-backed role authorization
- Protected API endpoints
- Case-insensitive email uniqueness
- Invalid token rejection
- Prevention of unauthorized administrative operations

### Event Management

- Create events
- Update events
- Delete eligible events
- List upcoming events
- Unique event codes
- Administrator-only event modifications
- Event inventory management
- Event price validation
- Event date and time management

### Event Search and Filtering

Events can be filtered by:

- Event name
- Venue
- Category
- Start date
- End date
- Minimum ticket price
- Maximum ticket price

Multiple filters can be combined.

Past and started events are excluded from upcoming event discovery.

### Ticket Booking

- Authenticated ticket booking
- Multiple tickets per booking
- Automatic inventory deduction
- Persistent booking records
- Server-side booking price calculation
- Booking price snapshots
- Positive ticket quantity validation
- Available seat validation
- Past-event booking restrictions
- Booking total overflow protection
- Concurrent booking protection

### Administrator Seat Additions

- Administrator-only inventory additions
- Positive seat quantity validation
- Atomic inventory increments
- Inventory overflow protection
- Sold-out event restocking
- Concurrent seat addition protection

### Booking History

- Retrieve authenticated user's bookings
- Booking ownership enforcement
- Customer data isolation
- Newest-first chronological ordering
- Deterministic secondary ordering by booking ID
- Confirmed and cancelled booking records
- Preservation of original booking timestamps
- Preservation of original ticket quantities
- Preservation of booking price snapshots

### Transactional Cancellation

- Authenticated booking cancellation
- Booking owner authorization
- Cancellation before the event starts
- Automatic inventory restoration
- Duplicate cancellation prevention
- Concurrent cancellation protection
- Inventory overflow validation
- Atomic booking status updates
- Atomic inventory restoration
- Database-level rollback protection
- Preservation of cancelled booking records

### Transactional Integrity

- PostgreSQL database transactions
- Row-level event locking
- Prevention of ticket overselling
- Prevention of lost inventory updates
- Consistent inventory mutations
- Automatic transaction rollback
- Conditional booking status transitions
- Concurrent booking and cancellation protection

---

## Technology Stack

### Backend

| Technology      | Purpose                    |
| --------------- | -------------------------- |
| Node.js         | JavaScript runtime         |
| TypeScript      | Type safety                |
| Express         | REST API framework         |
| Prisma ORM      | Database access            |
| PostgreSQL      | Relational database        |
| Zod             | Request validation         |
| bcryptjs        | Password hashing           |
| JSON Web Tokens | Authentication             |
| Helmet          | HTTP security headers      |
| CORS            | Cross-origin configuration |

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS

Frontend functionality will be implemented during the upcoming phases.

### Testing

| Technology          | Purpose                          |
| ------------------- | -------------------------------- |
| Vitest              | Database and integration testing |
| Supertest           | HTTP API testing                 |
| Node.js Test Runner | API and business policy testing  |
| PostgreSQL          | Real database verification       |

### Development Infrastructure

- Docker
- Docker Compose
- Git
- GitHub
- npm

Exact dependency versions are maintained in the package manifests and lockfiles.

---

## Project Structure

The principal project files are organized as follows:

```text
KDD-Kata/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   │
│   ├── src/
│   │   ├── generated/
│   │   ├── admin.ts
│   │   ├── app.ts
│   │   ├── auth.ts
│   │   ├── booking.ts
│   │   ├── bookings.ts
│   │   ├── event-filters.ts
│   │   ├── event-query.ts
│   │   ├── events.ts
│   │   ├── http.ts
│   │   ├── prisma-store.ts
│   │   ├── server.ts
│   │   └── store.ts
│   │
│   ├── tests/
│   │   ├── api/
│   │   │   ├── auth.mjs
│   │   │   ├── bookings.mjs
│   │   │   ├── booking-history.mjs
│   │   │   ├── booking-authorization.mjs
│   │   │   ├── cancellation.mjs
│   │   │   ├── cancellation-boundaries.mjs
│   │   │   ├── event-fixtures.mjs
│   │   │   ├── events.mjs
│   │   │   ├── query.mjs
│   │   │   ├── search.mjs
│   │   │   ├── seat-additions.mjs
│   │   │   └── support.mjs
│   │   │
│   │   ├── helpers/
│   │   │   └── database.ts
│   │   │
│   │   ├── api-postgres.test.ts
│   │   ├── booking-concurrency.test.ts
│   │   ├── booking-postgres.test.ts
│   │   ├── booking-schema.test.ts
│   │   ├── cancellation-postgres.test.ts
│   │   ├── database.test.ts
│   │   ├── environment.test.ts
│   │   └── event-schema.test.ts
│   │
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
├── prompts/
├── reports/
├── .env.example
├── compose.yaml
└── README.md
```

---

## Application Architecture

Ticketly separates HTTP routing, authentication, business logic and database persistence.

```mermaid
flowchart TD
    A[Client Application] --> B[Express REST API]
    B --> C[Authentication Middleware]
    C --> D[Authorization]
    D --> E[Request Validation]
    E --> F[Application Business Rules]
    F --> G[Store Interface]
    G --> H[Prisma Store]
    H --> I[PostgreSQL]
    G -. Automated API Testing .-> J[In-Memory Store]
```

### Application Responsibilities

| Module           | Responsibility                              |
| ---------------- | ------------------------------------------- |
| app.ts           | Express application configuration           |
| server.ts        | Application startup and database connection |
| auth.ts          | Registration, login and authentication      |
| events.ts        | Event routes and ticket booking             |
| bookings.ts      | Booking history and cancellation routes     |
| booking.ts       | Booking and inventory business rules        |
| event-filters.ts | Event filter validation                     |
| event-query.ts   | Prisma query construction                   |
| store.ts         | Persistence interfaces and domain records   |
| prisma-store.ts  | PostgreSQL persistence and transactions     |
| http.ts          | HTTP error handling                         |
| admin.ts         | Administrator account management            |

### Dependency Injection

The application accepts a store implementation and an injectable clock.

This provides:

- Separation of HTTP and persistence logic
- Deterministic time-dependent tests
- In-memory API testing
- PostgreSQL integration testing
- Reduced coupling between application components

### Testing Architecture

The in-memory store allows API behaviour to be verified without a database connection.

PostgreSQL integration tests independently verify:

- Database persistence
- Database constraints
- Transactional consistency
- Row-level locking
- Concurrent operations
- Rollback behaviour

---

## Database Design

The application uses three primary entities.

### User

| Field        | Purpose                |
| ------------ | ---------------------- |
| id           | Unique user identifier |
| name         | User name              |
| email        | Unique email address   |
| passwordHash | Secure password hash   |
| role         | CUSTOMER or ADMIN      |

### Event

| Field            | Purpose                     |
| ---------------- | --------------------------- |
| id               | Unique event identifier     |
| eventCode        | Unique event code           |
| name             | Event name                  |
| venue            | Event location              |
| category         | Event category              |
| startsAt         | Event start date and time   |
| ticketPricePaise | Individual ticket price     |
| availableSeats   | Current available inventory |
| createdAt        | Creation timestamp          |
| updatedAt        | Modification timestamp      |

### Booking

| Field           | Purpose                         |
| --------------- | ------------------------------- |
| id              | Unique booking identifier       |
| userId          | Booking owner                   |
| eventId         | Associated event                |
| tickets         | Original booked ticket quantity |
| totalPricePaise | Original booking price          |
| status          | CONFIRMED or CANCELLED          |
| bookedAt        | Original booking timestamp      |

### Entity Relationships

```mermaid
erDiagram
    USER ||--o{ BOOKING : places
    EVENT ||--o{ BOOKING : receives

    USER {
        uuid id PK
        string name
        string email UK
        string passwordHash
        string role
    }

    EVENT {
        uuid id PK
        string eventCode UK
        string name
        string venue
        string category
        datetime startsAt
        int ticketPricePaise
        int availableSeats
        datetime createdAt
        datetime updatedAt
    }

    BOOKING {
        uuid id PK
        uuid userId FK
        uuid eventId FK
        int tickets
        int totalPricePaise
        string status
        datetime bookedAt
    }
```

### Database Integrity

Data integrity is maintained through:

- UUID primary keys
- Foreign-key relationships
- Unique email addresses
- Unique event codes
- Booking status enumeration
- Non-negative inventory constraints
- Non-negative price constraints
- Positive booking quantity constraints

### Monetary Values

Monetary values are represented using integer paise instead of floating-point currency values.

Examples:

| Rupees   | Stored Paise |
| -------- | ------------ |
| INR 100  | 10000        |
| INR 250  | 25000        |
| INR 500  | 50000        |
| INR 1000 | 100000       |

This avoids floating-point rounding errors during booking price calculations.

The original booking total is preserved even if the event ticket price changes later.

---

## Transactional Inventory Management

Booking, cancellation and administrator seat addition operations share a common event-locking strategy.

The relevant event row is locked using PostgreSQL:

```sql
SELECT *
FROM "events"
WHERE "id" = $1
FOR UPDATE;
```

The application uses Read Committed transaction isolation together with explicit row-level locking.

The lock serializes inventory mutations for the same event.

### Shared Event Lock

```mermaid
flowchart TD
    A[Ticket Booking] --> D[Event Row Lock]
    B[Booking Cancellation] --> D
    C[Administrator Seat Addition] --> D
    D --> E[Read Latest Inventory]
    E --> F[Validate Business Rules]
    F --> G[Apply Inventory Changes]
    G --> H[Commit Transaction]
```

---

## Ticket Booking Transaction

The booking operation follows this workflow:

1. Authenticate the request.
2. Validate the event identifier.
3. Validate the requested ticket quantity.
4. Begin a PostgreSQL transaction.
5. Acquire the event row lock.
6. Validate the event start time.
7. Check available inventory.
8. Calculate the booking total.
9. Deduct the requested ticket quantity.
10. Create the confirmed booking record.
11. Commit the transaction.

```mermaid
flowchart TD
    A[Booking Request] --> B[Authenticate]
    B --> C[Begin Transaction]
    C --> D[Lock Event Row]
    D --> E{Booking Valid?}
    E -- No --> F[Reject and Rollback]
    E -- Yes --> G[Deduct Inventory]
    G --> H[Create Confirmed Booking]
    H --> I[Commit]
    I --> J[Return Booking]
```

If booking creation fails after inventory deduction, PostgreSQL rolls back the inventory change.

### Concurrent Booking Example

An event has one remaining seat.

Two customers attempt to book that seat simultaneously.

Expected result:

- One booking succeeds.
- The other booking is rejected.
- Available seats become zero.
- Exactly one booking record is created.
- Inventory never becomes negative.

---

## Administrator Seat Addition Transaction

Administrator seat additions use the shared event row lock.

The operation follows this workflow:

1. Authenticate the request.
2. Verify administrator authorization.
3. Validate the event identifier.
4. Validate the additional seat quantity.
5. Begin a database transaction.
6. Acquire the event row lock.
7. Validate inventory overflow.
8. Increment available inventory.
9. Commit the transaction.
10. Return the updated event.

Example:

| Operation                   | Available Seats |
| --------------------------- | --------------- |
| Initial inventory           | 20              |
| Administrator adds 10 seats | 30              |
| Customer books 3 tickets    | 27              |

The operation uses an atomic inventory increment rather than an application-side read-and-replace update.

---

## Booking History

The booking history endpoint retrieves bookings belonging exclusively to the authenticated user.

The user identifier is extracted from the authenticated identity.

Client-supplied user identifiers do not determine which booking records are returned.

The database query is equivalent to:

```sql
SELECT *
FROM bookings
WHERE "userId" = $1
ORDER BY "bookedAt" DESC, id ASC;
```

Booking history includes:

- Confirmed bookings
- Cancelled bookings
- Original booking quantities
- Original booking prices
- Original booking timestamps

Users without bookings receive an empty array.

Administrator privileges do not automatically provide access to other users' personal booking history.

---

## Transactional Cancellation

Cancellation restores the original ticket quantity while retaining the booking record.

### Cancellation Eligibility

A booking can be cancelled when:

- The request is authenticated.
- The booking belongs to the authenticated user.
- The booking exists.
- The booking status is CONFIRMED.
- The event has not started.
- Inventory restoration does not exceed the supported integer range.

### Cancellation Transaction

1. Authenticate the request.
2. Validate the booking identifier.
3. Begin a database transaction.
4. Find the booking using its ID and owner ID.
5. Acquire the associated event row lock.
6. Retrieve the latest booking state.
7. Validate cancellation eligibility.
8. Validate inventory restoration.
9. Conditionally change the booking status to CANCELLED.
10. Restore the original ticket quantity.
11. Commit the transaction.
12. Return the updated booking record.

```mermaid
flowchart TD
    A[Cancellation Request] --> B[Authenticate]
    B --> C[Begin Transaction]
    C --> D[Verify Booking Ownership]
    D --> E[Lock Event Row]
    E --> F[Read Latest Booking State]
    F --> G{Cancellation Eligible?}
    G -- No --> H[Reject and Rollback]
    G -- Yes --> I[Set Status CANCELLED]
    I --> J[Restore Inventory]
    J --> K[Commit Transaction]
    K --> L[Return Cancelled Booking]
```

### Booking State Transition

```mermaid
stateDiagram-v2
    [*] --> CONFIRMED
    CONFIRMED --> CANCELLED: Eligible cancellation
    CANCELLED --> [*]
```

Cancellation does not physically delete the booking.

The original booking ID, ticket quantity, price and timestamp remain unchanged.

### Duplicate Cancellation Protection

A cancelled booking cannot restore seats again.

The application:

- Re-reads booking status after acquiring the event lock.
- Uses a conditional CONFIRMED-to-CANCELLED update.
- Rejects subsequent cancellation attempts.
- Preserves inventory after rejected cancellation requests.

### Cancellation Time Boundary

Cancellation is permitted strictly before the event start time.

Cancellation is rejected at or after the event start time.

### Concurrent Cancellation Example

| Operation                | Available Seats | Booking Status |
| ------------------------ | --------------- | -------------- |
| Initial inventory        | 20              | Not booked     |
| Customer books 3 tickets | 17              | CONFIRMED      |
| First cancellation       | 20              | CANCELLED      |
| Repeated cancellation    | 20              | CANCELLED      |

Only the first cancellation restores inventory.

### Transaction Rollback

If inventory restoration fails after the booking status update, the entire transaction is rolled back.

Both the booking status and available inventory remain unchanged.

---

## API Endpoints

| Method | Endpoint                  | Access        | Success |
| ------ | ------------------------- | ------------- | ------- |
| POST   | /api/auth/register        | Public        | 201     |
| POST   | /api/auth/login           | Public        | 200     |
| GET    | /api/events               | Authenticated | 200     |
| GET    | /api/events/search        | Authenticated | 200     |
| POST   | /api/events               | Admin         | 201     |
| PUT    | /api/events/:id           | Admin         | 200     |
| DELETE | /api/events/:id           | Admin         | 204     |
| POST   | /api/events/:id/book      | Authenticated | 201     |
| POST   | /api/events/:id/add-seats | Admin         | 200     |
| GET    | /api/bookings             | Authenticated | 200     |
| POST   | /api/bookings/:id/cancel  | Booking owner | 200     |

All event and booking endpoints require a valid JWT.

Protected requests use:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

---

## API Examples

### 1. Register Customer

```http
POST /api/auth/register
```

Request:

```json
{
  "name": "Example Customer",
  "email": "customer@example.com",
  "password": "example-password-123"
}
```

Public registration creates customer accounts only.

Passwords are securely hashed before persistence.

Password hashes are never returned in authentication responses.

### 2. Login

```http
POST /api/auth/login
```

Request:

```json
{
  "email": "customer@example.com",
  "password": "example-password-123"
}
```

Successful authentication returns user information and a JWT.

Use the token for subsequent protected requests.

### 3. Create Event

```http
POST /api/events
```

Administrator access required.

Request:

```json
{
  "eventCode": "MUSIC-01",
  "name": "Live Music",
  "venue": "Pune",
  "category": "Music",
  "startsAt": "2027-06-15T18:00:00+05:30",
  "ticketPricePaise": 50000,
  "availableSeats": 100
}
```

Use a future event date when testing booking operations.

### 4. List Upcoming Events

```http
GET /api/events
```

Returns upcoming events ordered by start date and time, with event ID as the secondary sort key.

Past and started events are excluded.

### 5. Search Events

```http
GET /api/events/search?name=music&venue=Pune
```

Supported filters:

| Parameter     | Behaviour                    |
| ------------- | ---------------------------- |
| name          | Case-insensitive substring   |
| venue         | Case-insensitive substring   |
| category      | Case-insensitive exact match |
| from          | Inclusive minimum date       |
| to            | Inclusive maximum date       |
| minPricePaise | Inclusive minimum price      |
| maxPricePaise | Inclusive maximum price      |

Multiple filters are combined using AND.

Date-only filters use UTC day boundaries.

Invalid, repeated or inverted filter parameters are rejected.

Example:

```http
GET /api/events/search?category=Music&minPricePaise=10000&maxPricePaise=50000
```

### 6. Book Tickets

```http
POST /api/events/:id/book
```

Request:

```json
{
  "tickets": 2
}
```

Example response:

```json
{
  "id": "booking-uuid",
  "userId": "customer-uuid",
  "eventId": "event-uuid",
  "tickets": 2,
  "totalPricePaise": 100000,
  "status": "CONFIRMED",
  "bookedAt": "2026-12-13T07:00:00.000Z"
}
```

Success status: 201.

The booking owner is determined from authentication.

The booking price is calculated on the server.

The client cannot choose another booking owner or override the booking price.

### 7. Add Event Seats

```http
POST /api/events/:id/add-seats
```

Administrator access required.

Request:

```json
{
  "seats": 10
}
```

Success status: 200.

Returns the updated event record.

The additional seat quantity is atomically added to existing inventory.

### 8. Retrieve Booking History

```http
GET /api/bookings
```

Example response:

```json
[
  {
    "id": "booking-uuid",
    "userId": "customer-uuid",
    "eventId": "event-uuid",
    "tickets": 2,
    "totalPricePaise": 100000,
    "status": "CONFIRMED",
    "bookedAt": "2026-12-13T07:00:00.000Z"
  }
]
```

Success status: 200.

The response contains only bookings belonging to the authenticated user.

Confirmed and cancelled bookings are included.

Users without bookings receive:

```json
[]
```

### 9. Cancel Booking

```http
POST /api/bookings/:id/cancel
```

No request body is required.

Example response:

```json
{
  "id": "booking-uuid",
  "userId": "customer-uuid",
  "eventId": "event-uuid",
  "tickets": 2,
  "totalPricePaise": 100000,
  "status": "CANCELLED",
  "bookedAt": "2026-12-13T07:00:00.000Z"
}
```

Success status: 200.

The booking status becomes CANCELLED and two seats are restored.

The original booking record remains available in booking history.

The example identifiers above are illustrative. Actual requests must use valid UUIDs.

---

## Error Handling

The API uses structured error responses.

Example:

```json
{
  "error": {
    "code": "INSUFFICIENT_SEATS",
    "message": "Not enough available seats"
  }
}
```

### HTTP Status Codes

| Status | Meaning                              |
| ------ | ------------------------------------ |
| 200    | Successful request                   |
| 201    | Resource created                     |
| 204    | Successful deletion                  |
| 400    | Invalid request or unsupported value |
| 401    | Authentication required or invalid   |
| 403    | Insufficient permissions             |
| 404    | Resource not found                   |
| 409    | Resource or business-rule conflict   |
| 500    | Unexpected server error              |

### Booking Business Errors

| Error Code                | Status |
| ------------------------- | ------ |
| INVALID_QUANTITY          | 400    |
| PRICE_OVERFLOW            | 400    |
| INVENTORY_OVERFLOW        | 400    |
| EVENT_NOT_FOUND           | 404    |
| BOOKING_NOT_FOUND         | 404    |
| EVENT_STARTED             | 409    |
| INSUFFICIENT_SEATS        | 409    |
| BOOKING_ALREADY_CANCELLED | 409    |

Requests targeting nonexistent bookings and bookings belonging to other users return identical not-found responses.

This prevents disclosure of another user's booking existence through response content.

---

## Local Development Setup

### Prerequisites

- Compatible Node.js installation
- npm
- Docker Desktop
- Git

The development environment uses Node.js 24.

Use the package manifests and lockfiles as the source of truth for dependency requirements.

### Step 1 — Clone Repository

```bash
git clone https://github.com/anirudhsonawane/KDD-Kata.git

cd KDD-Kata
```

### Step 2 — Configure Root Environment

From the repository root:

```bash
[ -f .env ] || cp .env.example .env
```

Review the environment configuration before starting PostgreSQL.

### Step 3 — Start PostgreSQL

```bash
docker compose up -d --wait
```

Check the running containers:

```bash
docker ps
```

The local development configuration uses PostgreSQL on port 5433.

If an existing Ticketly container causes a container name conflict, inspect it:

```bash
docker ps -a --filter name=ticketly-postgres
```

Do not remove an existing container or database volume without checking its ownership and contents.

### Step 4 — Configure Test Database

The development and test environments use separate databases.

| Database      | Purpose           |
| ------------- | ----------------- |
| ticketly      | Local development |
| ticketly_test | Automated testing |

Check whether the test database exists:

```bash
docker exec ticketly-postgres psql \
  -U ticketly \
  -d ticketly \
  -c "SELECT datname FROM pg_database WHERE datname='ticketly_test';"
```

If the database does not exist, create it:

```bash
docker exec ticketly-postgres psql \
  -U ticketly \
  -d ticketly \
  -c "CREATE DATABASE ticketly_test;"
```

Do not run database integration tests against a production database.

### Step 5 — Install Backend Dependencies

```bash
cd backend

npm ci
```

### Step 6 — Configure Backend Environment

```bash
[ -f .env ] || cp .env.example .env
```

Required environment variables include:

```text
DATABASE_URL
TEST_DATABASE_URL
PORT
JWT_SECRET
```

Use the provided environment template for connection details.

Generate a secure local JWT secret:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Update JWT_SECRET in backend/.env.

Never commit actual environment credentials or JWT secrets.

### Step 7 — Validate Database Configuration

```bash
npm run db:validate
```

### Step 8 — Apply Database Migrations

Apply migrations to the development database:

```bash
npm run db:deploy
```

Apply migrations to the dedicated test database:

```bash
DATABASE_URL="$(node --env-file=.env -p 'process.env.TEST_DATABASE_URL')" npm run db:deploy
```

Generate Prisma Client:

```bash
npm run db:generate
```

Both databases must contain the required migrations before running integration tests.

Consult backend/package.json for the available database scripts.

### Step 9 — Start Backend

```bash
npm run dev
```

The backend URL depends on the configured PORT.

The local development configuration previously uses:

```text
http://127.0.0.1:8000
```

### Step 10 — Start Frontend

Open a separate terminal from the repository root.

```bash
cd frontend

npm ci

npm run dev
```

Default Vite development URL:

```text
http://localhost:5173
```

The frontend currently contains the development scaffold.

Customer and administrator interfaces will be implemented during the upcoming phases.

---

## Administrator Setup

Public registration creates customer accounts.

To configure an administrator:

1. Register an account normally.
2. Open a trusted local backend terminal.
3. Promote the existing account.

```bash
npm run db:admin -- admin@example.test
```

Replace the example email with the actual registered account email.

Administrator privileges cannot be obtained through public registration.

The application validates the authenticated user's role against the database.

Administrator privileges allow event management but do not automatically authorize access to another user's bookings.

---

## Test-Driven Development

The project follows the RED-GREEN-REFACTOR development cycle.

```mermaid
flowchart LR
    A[RED] --> B[GREEN]
    B --> C[REFACTOR]
    C --> D[VERIFY]
    D --> A
```

### RED

Write a test describing the expected behaviour.

Execute the test and verify that it fails for the intended reason before implementing the missing behaviour.

### GREEN

Implement the required behaviour.

Execute the new tests and existing regression tests.

### REFACTOR

Improve code organization and maintainability without changing verified behaviour.

### VERIFY

Execute the complete test suite, TypeScript verification and production build.

Additional regression tests may pass immediately when they verify behaviour that already exists.

No artificial failures are introduced merely to create RED commits.

---

## Running Tests

All backend commands must be executed from the backend directory.

### Run Complete Test Suite

```bash
npm test
```

### Run Database and Integration Tests

```bash
npm run test:db
```

### Run API and Business Policy Tests

```bash
npm run test:api
```

### Run Booking Concurrency Tests

```bash
npx vitest run tests/booking-concurrency.test.ts
```

### Run PostgreSQL Cancellation Tests

```bash
npx vitest run tests/cancellation-postgres.test.ts
```

### Run Booking History Tests

```bash
npm run build

node --test tests/api/booking-history.mjs
```

### Run Cancellation Tests

```bash
npm run build

node --test tests/api/cancellation.mjs
```

### Run Booking Authorization Tests

```bash
npm run build

node --test tests/api/booking-authorization.mjs
```

### Run Cancellation Boundary Tests

```bash
npm run build

node --test tests/api/cancellation-boundaries.mjs
```

### TypeScript Verification

```bash
npm run typecheck
```

### Production Build

```bash
npm run build
```

### Complete Verification

```bash
npm test && npm run typecheck && npm run build
```

---

## Testing Strategy

### API Tests

The API tests verify:

- Registration and login
- Authentication
- Authorization
- Event CRUD operations
- Event search and filtering
- Ticket booking
- Administrator seat additions
- Booking history
- Booking cancellation
- Booking ownership
- Cancellation boundaries
- Inventory overflow protection

### Database Tests

The database and integration tests verify:

- Database connectivity
- Environment configuration
- Event schema constraints
- Booking schema constraints
- API persistence through PostgreSQL
- Booking persistence
- Inventory deduction
- Concurrent booking protection
- Concurrent seat addition
- Cancellation persistence
- Inventory restoration
- Transaction rollback

### Test Database Isolation

Integration tests use the dedicated ticketly_test database.

Generated identifiers isolate test fixtures.

Test-created records are removed after execution.

The cancellation rollback test temporarily introduces a database constraint scoped to an isolated test event.

The temporary constraint is removed after execution.

---

## Phase 06 — Transactional Ticket Booking

### Implemented Functionality

- Authenticated ticket booking
- Automatic inventory deduction
- Confirmed booking persistence
- Booking price snapshots
- Booking quantity validation
- Seat availability validation
- Past-event booking restrictions
- Administrator-only seat additions
- Inventory overflow protection
- PostgreSQL row-level locking
- Atomic transactions
- Transaction rollback protection

### Verification

| Test Suite                     | Passed |
| ------------------------------ | ------ |
| Database and integration tests | 13/13  |
| API tests                      | 32/32  |
| Total                          | 45/45  |

### PostgreSQL Concurrency Scenarios

1. Two customers competing for the last seat.
2. Concurrent booking and seat addition.
3. Concurrent administrator seat additions.
4. Rollback when booking creation fails.
5. Inventory overflow rejection.

Additional verification:

- TypeScript verification: Passed
- Production build: Passed
- GitHub publication: Completed

Phase 06 is retained as a historical verification milestone.

---

## Phase 07 — Booking History and Transactional Cancellation

### Implemented Functionality

- Authenticated booking history
- Booking ownership enforcement
- Newest-first booking ordering
- Confirmed and cancelled booking records
- Secure cancellation endpoint
- Cancellation eligibility validation
- Event start-time restrictions
- Duplicate cancellation prevention
- Automatic inventory restoration
- Concurrent cancellation protection
- Inventory overflow validation
- Database-level transaction rollback
- Shared booking ownership lookup

### Phase 07 Verification

| Test Suite                     | Passed |
| ------------------------------ | ------ |
| Database and integration tests | 20/20  |
| API and business policy tests  | 51/51  |
| Total                          | 71/71  |

Additional verification:

- TypeScript verification: Passed
- Production build: Passed
- Full regression suite: Passed
- Git diff check: Passed
- Temporary test database constraint cleanup: Passed

### Phase 07 New Tests

| Category                               | New Tests |
| -------------------------------------- | --------- |
| Booking history                        | 4         |
| Booking cancellation                   | 5         |
| Booking authorization                  | 4         |
| Cancellation boundaries                | 6         |
| PostgreSQL integration and concurrency | 7         |
| Total new tests                        | 26        |

### PostgreSQL Cancellation Test Scenarios

1. Cancellation through the API persists the cancelled booking and restores inventory.
2. Unauthorized cancellation does not modify database state.
3. Concurrent duplicate cancellation restores inventory only once.
4. Concurrent booking, cancellation and restocking preserve inventory consistency.
5. Database failure during inventory restoration rolls back the booking status update.
6. Inventory overflow preserves the original confirmed booking.
7. Booking history returns the latest bookings first and retains cancelled records.

### Transaction Failure Simulation

A temporary database constraint is introduced to deliberately reject inventory restoration after the booking status update.

The test verifies that PostgreSQL rolls back the entire transaction.

The constraint is removed and the same cancellation is attempted successfully.

The final cleanup verification confirmed that no temporary rollback constraints remained in the test database.

---

## Test Suite Progression

| Milestone                             | Passing Tests |
| ------------------------------------- | ------------- |
| Phase 05 — Event search and filtering | 22            |
| Phase 06 — Transactional booking      | 45            |
| Phase 07.2 — Booking history          | 49            |
| Phase 07.4 — Booking cancellation     | 54            |
| Phase 07.5 — Booking authorization    | 58            |
| Phase 07.6 — Cancellation boundaries  | 64            |
| Phase 07.7 — PostgreSQL integration   | 71            |
| Phase 07.8 — Final refactoring        | 71            |

### Latest Verified Results

```text
Database and integration tests: 20 passed
API and business policy tests: 51 passed

Total tests: 71 passed
Failed tests: 0

TypeScript verification: Passed
Production build: Passed
```

Test results describe the verified development milestone.

They do not represent a guarantee of exhaustive coverage or production-scale performance.

---

## Security

The application implements the following security controls:

- Secure password hashing
- JWT-based authentication
- Database-backed role authorization
- Administrator-only event modifications
- Booking ownership enforcement
- Request payload validation
- Server-side booking price calculation
- Parameterized database queries
- Foreign-key constraints
- Unique database constraints
- Inventory validation
- Integer overflow protection
- HTTP security headers
- Environment credential isolation

### Booking Authorization

Booking history and cancellation use the authenticated user identifier.

Client-supplied user identifiers cannot grant access to another user's booking records.

Administrator privileges do not bypass booking ownership restrictions.

### Resource Information Protection

Unauthorized and nonexistent booking cancellation requests return identical HTTP status codes and error response content.

### Database Consistency

Booking, cancellation and incremental inventory updates use PostgreSQL transactions.

Row-level locking protects concurrent inventory mutations for the same event.

---

## Software Craftsmanship Practices

The project emphasizes:

- Test-Driven Development
- Separation of concerns
- Dependency injection
- Explicit business rules
- Consistent naming
- Type-safe domain interfaces
- Centralized error handling
- Incremental development
- Regression testing
- Database integrity
- Refactoring with verified behaviour

### Shared Event Locking

The lockEvent helper centralizes PostgreSQL event row locking.

It is shared by:

- Ticket booking
- Administrator seat additions
- Booking cancellation

### Shared Booking Ownership Lookup

The findOwnedBooking helper centralizes booking ownership validation.

Cancellation performs an initial ownership lookup and repeats the lookup after acquiring the event lock.

The second lookup ensures that the latest booking status is evaluated.

### Shared Business Rules

The booking business module provides:

- calculateBookingTotal
- calculateSeatAddition
- calculateCancellationInventory

These functions centralize inventory validation, booking restrictions and cancellation eligibility.

---

## Git Development Workflow

Development is organized into incremental commits.

Typical commit categories:

| Prefix   | Purpose                               |
| -------- | ------------------------------------- |
| test     | Add or strengthen tests               |
| feat     | Implement functionality               |
| fix      | Resolve defects                       |
| refactor | Improve internal code organization    |
| docs     | Update project documentation          |
| chore    | Development and configuration changes |

The development workflow is:

```text
RED
  |
GREEN
  |
REFACTOR
  |
VERIFY
  |
DOCUMENT
  |
PUSH
```

Completed development phases are verified before their remaining commits are pushed to GitHub.

### Phase 07 Commit History

| Commit  | Description                                             |
| ------- | ------------------------------------------------------- |
| 3f6f8f4 | Define customer booking history and ownership contracts |
| f9bd6f8 | Implement authenticated customer booking history        |
| 336819d | Define booking cancellation and inventory restoration   |
| 3ee2ac1 | Implement transactional booking cancellation            |
| 5119f1c | Strengthen booking ownership and authorization coverage |
| b91ffb7 | Cover cancellation eligibility and inventory boundaries |
| 8360b36 | Verify PostgreSQL cancellation concurrency and rollback |
| f3e470b | Centralize booking ownership lookup                     |

The Git repository contains the complete implementation and documentation history.

---

## Known Limitations

The project remains under active development.

### Frontend

- Customer interface is pending.
- Administrator interface is pending.
- Frontend integration testing is pending.
- Complete end-to-end system testing is pending.

### Booking History

Booking history currently returns booking records without embedded event metadata.

Pagination is not implemented.

These concerns will be evaluated during customer interface implementation.

### Inventory Replacement

The administrator PUT endpoint currently supports absolute inventory replacement.

Incremental inventory changes should use the dedicated add-seats endpoint.

An absolute replacement based on stale client data may overwrite inventory changed by another operation.

### Event Deletion

Events with existing bookings cannot be physically deleted under the current foreign-key restrictions.

### Payments

The application manages booking records and ticket inventory.

Payment processing and monetary refunds are not implemented.

Booking cancellation restores ticket inventory; it does not perform a financial refund.

### Production Infrastructure

- Production deployment is not configured.
- Production monitoring is not configured.
- Production-scale load testing is pending.
- Exhaustive concurrency testing has not been performed.

### Local Docker Configuration

An existing PostgreSQL container may cause a Docker Compose ownership or container name conflict.

The existing verified development database can be reused after inspecting its configuration.

Do not delete persistent database volumes as a routine troubleshooting step.

---

## My AI Usage

### AI Tools Used

ChatGPT.

### Purpose

AI assistance was used for:

- Assignment requirements analysis
- Development roadmap planning
- Technology selection
- Environment configuration
- Database schema and migration design
- Application architecture
- TDD test case design
- Backend implementation
- API contract design
- Authentication and authorization
- Transactional inventory management
- Booking history and cancellation
- Database concurrency testing
- Debugging and troubleshooting
- Code refactoring
- Documentation

### Development Process

The initial database work and Phase 02–05 extension included AI-generated implementation, tests and documentation.

AI-authored artifact commits were retained with their attribution.

During Phases 06 and 07, ChatGPT provided implementation guidance, replacement source files, test cases, database transaction strategies and documentation.

The developer applied the changes to the local project, executed automated tests, verified the reported behaviour and managed Git commits.

AI assistance contributed substantially to the implementation and is disclosed as part of the development process.

### Phase 06 AI Assistance

ChatGPT assisted with:

- Ticket booking business rules
- Transactional seat deduction
- PostgreSQL row-level locking
- Administrator seat additions
- Concurrent inventory operations
- Transaction rollback testing
- Shared event-locking refactoring

The verified Phase 06 milestone recorded 45 passing tests.

### Phase 07 AI Assistance

ChatGPT assisted with:

- Booking history API design
- Booking ownership validation
- Transactional cancellation
- Duplicate cancellation prevention
- Cancellation eligibility rules
- Authorization testing
- Inventory boundary testing
- PostgreSQL integration testing
- Database failure simulation
- Concurrency testing
- Shared ownership lookup refactoring

The verified Phase 07 milestone recorded 71 passing tests.

### Reflection

The development approach demonstrates how automated tests can define expected behaviour, detect regressions and support incremental refactoring.

The booking and cancellation implementation demonstrates the importance of database-level consistency when concurrent requests modify shared inventory.

AI-generated code and suggestions require human review and verification before acceptance.

A personal reflection describing the developer's own learning, decisions and experience will be added before final assessment submission.

### AI Session History

Original assessment-related AI sessions should be preserved in the prompts directory or through permitted conversation share links.

Original conversation history should not be replaced with fabricated transcripts.

Any redactions must follow the assessment requirements and protect private credentials or sensitive information.

---

## Upcoming Milestone

### Phase 08 — Customer Interface

Planned functionality:

- Frontend architecture
- Reusable design system
- Customer registration page
- Customer login page
- Authentication state management
- Protected routes
- Event discovery dashboard
- Event search and filtering
- Event availability display
- Ticket quantity selection
- Booking confirmation
- Customer booking history
- Booking cancellation
- Loading states
- Error states
- Empty states
- Responsive design
- Accessibility
- Frontend testing

### Phase 09 — Administrator Interface

Planned functionality:

- Administrator dashboard
- Event management
- Event creation
- Event editing
- Event deletion
- Inventory management
- Seat additions
- Administrative authorization
- Validation feedback
- Administrative interface testing

---

## Assessment

Incubyte Software Craftsperson Apprenticeship Assessment.

Project: Ticketly — Event Ticket Booking System.

Developer: Anirudh Sonawane.

Development methodology: Test-Driven Development.

Current verified milestone: Phase 07.

This repository documents an incremental development process focused on software craftsmanship, automated testing, maintainability, security and reliable transactional behaviour.
