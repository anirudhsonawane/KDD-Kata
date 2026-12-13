# Ticketly

A full-stack Event Ticket Booking System developed
for the Incubyte Software Craftsperson
Apprenticeship Assessment.

Ticketly provides authenticated event discovery,
administrative event management and transactional
ticket booking with PostgreSQL-backed inventory
management.

The project follows an incremental Test-Driven
Development (TDD) approach, emphasizing correctness,
maintainability, security and data consistency.

---

## Current Milestone

Phase 06 — Transactional Ticket Booking

## Development Roadmap

- [x] Phase 01 — Development environment
- [x] Phase 02 — Database schema and migrations
- [x] Phase 03 — Authentication and authorization
- [x] Phase 04 — Event CRUD operations
- [x] Phase 05 — Event search and filtering
- [x] Phase 06 — Transactional ticket booking
- [ ] Phase 07 — Booking history and cancellation
- [ ] Phase 08 — Customer interface
- [ ] Phase 09 — Administrator interface
- [ ] Phase 10 — Integration and system testing
- [ ] Phase 11 — Documentation and screenshots
- [ ] Phase 12 — Final assessment submission

The backend is implemented through Phase 06.
The frontend currently contains the initial
development scaffold.

---

## Features

### Authentication and Authorization

- Customer registration
- Secure password hashing using bcrypt
- JWT-based authentication
- Database-backed role authorization
- Customer and administrator roles
- Protected API endpoints
- Case-insensitive email uniqueness

### Event Management

- Create events
- Update events
- Delete events
- List upcoming events
- Unique event codes
- Event inventory management
- Administrator-only event modifications

### Event Search and Filtering

Events can be filtered by:

- Event name
- Venue
- Category
- Date range
- Ticket price range

Multiple filters can be combined.
Past events are excluded from upcoming event
discovery.

### Ticket Booking

- Authenticated ticket booking
- Multiple tickets per booking
- Automatic inventory deduction
- Persistent booking records
- Booking price snapshots
- Positive ticket quantity validation
- Available seat validation
- Past-event booking restrictions
- Booking total overflow protection

### Administrator Seat Additions

- Administrator-only inventory additions
- Positive seat quantity validation
- Atomic inventory increments
- Integer overflow protection
- Sold-out event restocking

### Transactional Integrity

- PostgreSQL database transactions
- Row-level locking
- Concurrent booking protection
- Prevention of overselling
- Prevention of lost inventory updates
- Automatic transaction rollback

---

## Technology Stack

### Backend

- Node.js 24
- TypeScript
- Express 5
- Prisma ORM 7.10.1
- PostgreSQL 17
- Zod
- bcryptjs
- JSON Web Tokens

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS

### Testing

- Vitest
- Supertest
- Node.js Test Runner
- PostgreSQL integration testing

### Development Infrastructure

- Docker
- Docker Compose
- Git
- GitHub

---

## Project Structure

```text
KDD-Kata/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── generated/
│   │   ├── admin.ts
│   │   ├── app.ts
│   │   ├── auth.ts
│   │   ├── booking.ts
│   │   ├── event-filters.ts
│   │   ├── event-query.ts
│   │   ├── events.ts
│   │   ├── http.ts
│   │   ├── prisma-store.ts
│   │   ├── server.ts
│   │   └── store.ts
│   ├── tests/
│   │   ├── api/
│   │   │   ├── auth.mjs
│   │   │   ├── bookings.mjs
│   │   │   ├── event-fixtures.mjs
│   │   │   ├── events.mjs
│   │   │   ├── query.mjs
│   │   │   ├── search.mjs
│   │   │   ├── seat-additions.mjs
│   │   │   └── support.mjs
│   │   ├── helpers/
│   │   ├── api-postgres.test.ts
│   │   ├── booking-concurrency.test.ts
│   │   ├── booking-postgres.test.ts
│   │   ├── booking-schema.test.ts
│   │   ├── database.test.ts
│   │   ├── environment.test.ts
│   │   └── event-schema.test.ts
│   ├── .env.example
│   ├── package.json
│   ├── prisma7.config.ts
│   └── tsconfig.json
├── frontend/
├── prompts/
├── reports/
├── .env.example
├── compose.yaml
└── README.md
```

---

## Architecture

The backend separates HTTP routing, business logic,
authentication and database persistence.

```text
Client
  |
  v
Express API
  |
  v
Authentication and Authorization
  |
  v
Request Validation
  |
  v
Business Rules
  |
  v
Store Interface
  |
  v
Prisma ORM
  |
  v
PostgreSQL
```

### Application Design

`app.ts` creates an Express application using
dependency injection for the store and clock.

`server.ts` connects the production database
and starts the HTTP server.

`auth.ts` manages registration, login,
authentication and role authorization.

`events.ts` manages event discovery,
administrative event operations and booking routes.

`booking.ts` contains booking and inventory
business rules.

`event-filters.ts` validates event search parameters.

`event-query.ts` converts event filters into
Prisma queries.

`store.ts` defines persistence contracts.

`prisma-store.ts` implements PostgreSQL
persistence and transactional inventory operations.

The in-memory test store allows API behaviour
to be tested independently of PostgreSQL.

Real database integration tests verify
persistence, constraints and concurrency.

---

## Database Design

The application uses three primary entities.

### User

- Unique identifier
- Name
- Unique email address
- Password hash
- Role

### Event

- Unique identifier
- Unique event code
- Event name
- Venue
- Category
- Start date and time
- Ticket price in paise
- Available seats
- Creation and modification timestamps

### Booking

- Unique identifier
- User identifier
- Event identifier
- Ticket quantity
- Total booking price in paise
- Booking status
- Booking timestamp

### Relationships

```text
User  1 -------- N Booking
Event 1 -------- N Booking
```

Database integrity is maintained through:

- UUID primary keys
- Foreign-key constraints
- Unique constraints
- Booking status enumeration
- Non-negative inventory constraints
- Non-negative price constraints
- Positive booking quantity constraints

Monetary values are stored as integer paise
to avoid floating-point rounding errors.

---

## Transactional Booking Strategy

Ticket booking and seat addition operations
use PostgreSQL transactions.

Before modifying event inventory, the relevant
event row is locked using:

```sql
SELECT *
FROM "events"
WHERE "id" = $1
FOR UPDATE;
```

The shared event-locking operation prevents
simultaneous inventory mutations from reading
and modifying the same stale seat count.

### Booking Transaction

```text
Begin transaction
        |
        v
Lock event row
        |
        v
Validate event and ticket quantity
        |
        v
Check available seats
        |
        v
Calculate booking total
        |
        v
Deduct available seats
        |
        v
Create confirmed booking
        |
        v
Commit transaction
```

If any operation fails, the transaction
is rolled back.

### Concurrent Bookings

When multiple customers attempt to book
the final available seat, only one transaction
can successfully reserve that seat.

The remaining transaction receives an
insufficient inventory error.

### Concurrent Seat Additions

Administrator seat additions use the same
event-locking strategy and atomic increments.

This preserves inventory updates when bookings
and seat additions occur concurrently.

---

## API Endpoints

| Method | Endpoint                    | Access        | Success |
| ------ | --------------------------- | ------------- | ------- |
| POST   | `/api/auth/register`        | Public        | 201     |
| POST   | `/api/auth/login`           | Public        | 200     |
| GET    | `/api/events`               | Authenticated | 200     |
| GET    | `/api/events/search`        | Authenticated | 200     |
| POST   | `/api/events`               | Admin         | 201     |
| PUT    | `/api/events/:id`           | Admin         | 200     |
| DELETE | `/api/events/:id`           | Admin         | 204     |
| POST   | `/api/events/:id/book`      | Authenticated | 201     |
| POST   | `/api/events/:id/add-seats` | Admin         | 200     |

All event endpoints require a valid JWT.

```http
Authorization: Bearer <token>
Content-Type: application/json
```

---

## API Examples

### Register Customer

```http
POST /api/auth/register
```

```json
{
  "name": "Example Customer",
  "email": "customer@example.com",
  "password": "example-password"
}
```

Public registration creates customer accounts only.

### Login

```http
POST /api/auth/login
```

```json
{
  "email": "customer@example.com",
  "password": "example-password"
}
```

Registration and login return user information
and an authentication token.

Password hashes are never returned.

JWTs expire after eight hours.

### Create Event

```http
POST /api/events
```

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

### List Upcoming Events

```http
GET /api/events
```

Upcoming events are returned in chronological
order, with ID used as a secondary sort key.

Past and started events are excluded.

### Search Events

```http
GET /api/events/search?name=music&venue=Pune
```

Supported query parameters:

| Parameter     | Behaviour                         |
| ------------- | --------------------------------- |
| name          | Case-insensitive substring        |
| venue         | Case-insensitive substring        |
| category      | Case-insensitive exact match      |
| from          | Inclusive start date or timestamp |
| to            | Inclusive end date or timestamp   |
| minPricePaise | Inclusive minimum price           |
| maxPricePaise | Inclusive maximum price           |

Date-only filters use UTC day boundaries.

Multiple filters are combined using AND.

Invalid, empty, repeated, unknown or inverted
query parameters are rejected.

### Book Tickets

```http
POST /api/events/:id/book
```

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

The booking user is obtained from the
authenticated identity.

The client cannot choose the booking price
or another user's identity.

### Add Seats

```http
POST /api/events/:id/add-seats
```

```json
{
  "seats": 10
}
```

Returns the updated event record.

For example, adding ten seats to an event
with twenty available seats results in
thirty available seats.

This endpoint is restricted to administrators.

---

## Error Handling

The API returns structured errors.

```json
{
  "error": {
    "code": "INSUFFICIENT_SEATS",
    "message": "Not enough available seats"
  }
}
```

Validation errors may contain additional details.

| Status | Meaning                            |
| ------ | ---------------------------------- |
| 400    | Invalid request data               |
| 401    | Authentication required or invalid |
| 403    | Insufficient permissions           |
| 404    | Resource not found                 |
| 409    | Resource or business-rule conflict |
| 500    | Unexpected server error            |

---

## Local Development Setup

### Prerequisites

- Node.js 24
- npm
- Docker Desktop
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/anirudhsonawane/KDD-Kata.git
cd KDD-Kata
```

### 2. Configure PostgreSQL

From the repository root:

```bash
[ -f .env ] || cp .env.example .env

docker compose up -d --wait
```

PostgreSQL runs locally on port 5433.

If a previous Ticketly container already exists,
inspect it before creating or deleting containers.

```bash
docker ps -a --filter name=ticketly-postgres
```

Do not remove an existing database container or
volume without checking its contents and ownership.

### 3. Create the Test Database

Check whether the test database exists:

```bash
docker exec ticketly-postgres psql \
  -U ticketly -d ticketly \
  -c "SELECT datname FROM pg_database WHERE datname='ticketly_test';"
```

Create it only if it does not already exist:

```bash
docker exec ticketly-postgres psql \
  -U ticketly -d ticketly \
  -c "CREATE DATABASE ticketly_test;"
```

Development and automated tests use
separate databases.

| Database      | Purpose           |
| ------------- | ----------------- |
| ticketly      | Development       |
| ticketly_test | Automated testing |

### 4. Install Backend Dependencies

```bash
cd backend

npm ci

[ -f .env ] || cp .env.example .env
```

Configure the local environment using
the provided `.env.example` template.

Required environment variables:

```text
DATABASE_URL
TEST_DATABASE_URL
PORT
JWT_SECRET
```

Generate a local JWT secret:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Update `JWT_SECRET` in `backend/.env`.

Never commit environment secrets.

### 5. Apply Database Migrations

Validate the Prisma schema:

```bash
npm run db:validate
```

Apply development database migrations:

```bash
npm run db:deploy
```

Apply test database migrations:

```bash
DATABASE_URL="$(node --env-file=.env -p 'process.env.TEST_DATABASE_URL')" npm run db:deploy
```

Generate Prisma Client:

```bash
npm run db:generate
```

Both databases must contain all migrations
before executing the complete test suite.

### 6. Start the Backend

```bash
npm run dev
```

Backend URL:

```text
http://127.0.0.1:8000
```

The backend provides REST endpoints.
There is no homepage API route.

### 7. Start the Frontend

Open another terminal from the repository root:

```bash
cd frontend

npm ci
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

The customer and administrator interfaces
are pending implementation.

---

## Administrator Setup

Register a customer account normally.

Promote an existing account from a trusted
local backend terminal:

```bash
npm run db:admin -- admin@example.test
```

Use the email address of an existing account.

Administrator privileges cannot be obtained
through public registration.

Protected requests validate the user's role
against the database.

---

## Testing

The project follows Test-Driven Development.

### RED

Write a test describing expected behaviour
before implementing the feature.

### GREEN

Implement the required behaviour and verify
that the test passes.

### REFACTOR

Improve code organization while preserving
existing behaviour and passing tests.

Additional regression tests may pass immediately
when they verify behaviour already implemented.

### Run All Tests

From the backend directory:

```bash
npm test
```

### Run API Tests

```bash
npm run test:api
```

### Run Database Tests

```bash
npm run test:db
```

### Run Coverage

```bash
npm run test:coverage
```

Vitest coverage is reported separately from
the independent Node.js API test suite.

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

## Phase 06 Verification

| Test Suite                     | Passed |
| ------------------------------ | ------ |
| Database and integration tests | 13/13  |
| API and query tests            | 32/32  |
| Total                          | 45/45  |

Additional verification:

- TypeScript typecheck: Passed
- Production build: Passed
- PostgreSQL migrations: Applied
- Booking persistence: Verified
- Inventory deduction: Verified
- Seat addition: Verified
- Concurrent booking protection: Verified
- Transaction rollback: Verified

### Concurrency Test Scenarios

The PostgreSQL integration tests verify:

1. Two customers competing for the last seat.
2. Concurrent booking and seat addition.
3. Concurrent administrator seat additions.
4. Rollback when booking creation fails.
5. Rejection of inventory overflow.

No production-scale performance or throughput
claims are made.

Historical verification details and earlier
test execution limitations are preserved
in the reports directory.

---

## Security

- Passwords are hashed using bcrypt.
- JWT authentication protects event endpoints.
- Administrator privileges are checked
  against the database.
- Request payloads are validated using Zod.
- Database queries use parameterized values.
- Database constraints protect inventory integrity.
- Booking identity comes from authentication.
- Booking totals are calculated server-side.
- Environment credentials are excluded from Git.

---

## Git Development Workflow

Development is organized into incremental
feature, test, refactor and documentation commits.

The typical workflow is:

```text
RED -> GREEN -> REFACTOR -> VERIFY -> PUSH
```

Commit examples:

```text
test: define customer ticket booking behaviour

feat: implement transactional ticket booking

test: cover booking validation and boundary conditions

test: verify booking persistence and inventory in PostgreSQL

test: define administrator seat addition behaviour

feat: implement transactional administrator seat additions

test: verify concurrent bookings and transaction rollback
```

Each completed phase is verified before its
remaining commits are pushed to GitHub.

---

## Known Limitations

The project remains under active development.

- Booking history is pending.
- Booking cancellation is pending.
- Customer interface is pending.
- Administrator interface is pending.
- Complete system testing is pending.
- Production deployment is not configured.

The administrator PUT endpoint currently supports
absolute inventory replacement.

Incremental inventory changes should use the
dedicated add-seats endpoint to avoid overwriting
inventory changed by another operation.

Events with existing bookings cannot be
physically deleted under the current
foreign-key restrictions.

Concurrency tests verify transactional correctness
under the tested scenarios, rather than
production-scale load capacity.

---

## My AI Usage

### Tools Used

ChatGPT.

### Usage

AI assistance was used for:

- Requirements analysis and project planning
- Technology selection
- Development environment configuration
- Database schema and migration design
- Test case design
- API architecture and implementation
- Transaction and concurrency strategies
- Debugging and troubleshooting
- Code refactoring
- Documentation

The initial database work and Phase 02–05
extension included AI-generated implementation,
tests and documentation. AI-authored artifact
commits were retained with their attribution.

During Phase 06, ChatGPT provided implementation
guidance, test cases and replacement source code.
The developer applied the changes, executed
local verification and managed Git commits.

### Reflection

The TDD workflow provides a structured approach
to defining expected behaviour, implementing
features and detecting regressions.

The transactional booking implementation
illustrates the importance of database-level
consistency, particularly when concurrent
requests modify shared inventory.

AI-generated suggestions and code require
review and verification before acceptance.

The developer's personal reflection on AI usage
and learning should be added before final submission.

### AI Session History

Original assessment-related AI sessions
must be preserved in the `prompts/` directory
or through permitted public share links.

Conversation history should not be replaced
with fabricated transcripts or summaries.

Only permitted privacy redactions should be made.

---

## Next Milestone

Phase 07 — Booking History and Cancellation

Planned functionality:

- Retrieve authenticated customer bookings
- Display booking details and status
- Enforce booking ownership
- Cancel eligible bookings
- Restore event inventory transactionally
- Prevent repeated cancellation
- Verify cancellation rollback and concurrency

---

## Assessment

Incubyte Software Craftsperson
Apprenticeship Assessment.

Developed by Anirudh Sonawane.

This repository documents an incremental
software development and testing process.
