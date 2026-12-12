# Ticketly

Event Ticket Booking System — Incubyte Software Craftsperson Apprenticeship assessment.

## Current milestone: Phase 05 (backend implementation)

This is an incremental assessment project, not a completed booking product.

- [x] 01 — Development environment (React, Tailwind, Express, TypeScript, Prisma, PostgreSQL)
- [x] 02 — User, event and booking schema and SQL migrations
- [x] 03 — Registration, login, JWT and database-backed role authorization
- [x] 04 — Protected event CRUD and upcoming event list
- [x] 05 — Event search and filtering
- [ ] 06 — Transactional ticket booking and add-seats API
- [ ] 07 — My bookings and cancellation
- [ ] 08–09 — Customer and administrator UI
- [ ] 10–12 — Complete integration/concurrency suite, documentation, screenshots, AI history and submission

Implementation is present through Phase 05. Fresh Prisma generation, real Docker/PostgreSQL migration and the complete Vitest suite must still be verified on the developer's machine. The frontend remains the initial environment screen.

## Stack and architecture

Node.js 24, TypeScript, Express 5, PostgreSQL 17 (Docker), Prisma 7.10.1, Zod, bcryptjs and JWT. React/Vite/Tailwind are installed for the frontend. Vitest/Supertest are used for database integration, and the Node test runner with Supertest for independent API contract tests. The application itself contains no Python.

`backend/src/app.ts` creates an Express app with injected storage and clock, making tests independent of server startup. `server.ts` wires the production Prisma adapter. `auth.ts`, `events.ts`, `event-filters.ts`, `event-query.ts`, `http.ts` and `store.ts` separate authentication, HTTP policy, filter parsing, persistence queries and contracts.

The database uses UUID primary keys, unique email/event codes, timezone-aware timestamps and integer paise. The booking table has foreign keys, a status enum and a price snapshot; booking actions are not yet implemented. SQL CHECK constraints prohibit negative price or inventory and non-positive booking quantity. Event deletion is physical for events without bookings and rejected with 409 if bookings reference the event, preserving booking records. Event update uses a complete PUT body; concurrency-safe inventory mutation will be addressed in Phase 06.

## Local setup

Prerequisites: Node.js 24, npm and Docker Desktop.

1. From the repository root, create `.env` from `.env.example` if it does not already exist, then start PostgreSQL.

   ```bash
   cp -n .env.example .env
   docker compose up -d --wait
   ```

2. Create the separate test database **only if it does not already exist**:

   ```bash
   docker compose exec postgres psql -U ticketly -d ticketly -c "SELECT datname FROM pg_database WHERE datname='ticketly_test';"
   docker compose exec postgres psql -U ticketly -d ticketly -c "CREATE DATABASE ticketly_test;"
   ```

3. Install backend dependencies and configure its environment.

   ```bash
   cd backend
   npm ci
   cp -n .env.example .env
   ```

   If you already have `backend/.env`, keep it; add any missing values from `.env.example`. Replace `JWT_SECRET` with a locally generated random secret (do not commit it). Example generation:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   The database URL in `backend/.env` targets `ticketly` on port 5433. `TEST_DATABASE_URL` must target `ticketly_test`. The Compose credentials in the templates are local development examples, not production secrets.

4. Validate, apply migrations to both databases and regenerate the client.

   ```bash
   npm run db:validate
   npm run db:deploy
   npm run db:generate
   DATABASE_URL="postgresql://ticketly:ticketly_local_dev@127.0.0.1:5433/ticketly_test?schema=public" npm run db:deploy
   npm run typecheck
   npm run build
   npm test
   ```

5. Start the API.

   ```bash
   npm run dev
   ```

   The API listens at `http://127.0.0.1:8000`. There is no homepage API route.

6. In another terminal, start the frontend scaffold.

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

   Visit `http://localhost:5173`. The product UI is intentionally out of scope for this milestone.

## Admin setup

Register an account normally, then explicitly promote it from a trusted local backend terminal:

```bash
npm run db:admin -- admin@example.test
```

Use the email of an account you created. Public registration never grants admin privileges; the server reads role from the database on every protected request.

## API contract

All event routes require `Authorization: Bearer <token>`. Register/login are public.

| Method | Route | Access | Success |
| --- | --- | --- | --- |
| POST | /api/auth/register | Public | 201 |
| POST | /api/auth/login | Public | 200 |
| GET | /api/events | Authenticated | 200 |
| GET | /api/events/search | Authenticated | 200 |
| POST | /api/events | Admin | 201 |
| PUT | /api/events/:id | Admin | 200 |
| DELETE | /api/events/:id | Admin | 204 |

Registration accepts `name`, `email`, `password`; login accepts `email`, `password`. Both return `{ user: { id, name, email, role }, token }`. Password hashes are never returned. Email is normalized to lowercase. JWTs expire after eight hours.

Example event request:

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

`GET /api/events` returns an array of upcoming events, sorted by start time (then ID). Past/started events are excluded.

Search parameters can be combined with AND:
- `name`, `venue`: case-insensitive substring
- `category`: case-insensitive exact match
- `from`, `to`: inclusive ISO timestamps or ISO calendar dates (UTC day boundaries)
- `minPricePaise`, `maxPricePaise`: inclusive integer paise
- Empty, repeated, unknown, invalid or inverted filters are rejected.

Example: `/api/events/search?name=music&venue=Pune&from=2027-01-01&maxPricePaise=100000`.

Errors use `{ "error": { "code": "...", "message": "..." } }`, with optional validation details. Expected statuses include 400 invalid data, 401 missing/invalid credentials, 403 insufficient permission, 404 missing event and 409 duplicate code/email or event referenced by bookings.

## Tests and verification

```bash
cd backend
npm run test:api      # Node test runner + Supertest (requires generated client to compile)
npm run test:db       # Vitest database schema and real Prisma/PostgreSQL integration tests
npm test              # both suites
npm run test:coverage # Vitest coverage, not a combined coverage figure
```

The original six Git commits are preserved. New API tests were written and executed before implementation; RED/GREEN logs are in `reports/`. In the artifact environment, all 15 API/query tests passed, using Node 22.16 and system TypeScript 5.8.3 with the original generated User/Event client. SQL migrations and production Prisma adapter behaviour were additionally checked against a PostgreSQL WASM engine. The real Docker/PostgreSQL suite, configured TypeScript 7 compiler and fresh Prisma generation remain to be checked locally. The schema tests were written before their migration but their original RED execution was blocked; the later WASM check is retrospective.

See `reports/verification.md` for the actual test scope and known limitations. No coverage percentage is claimed for this milestone.

## My AI Usage

### Tools used

ChatGPT assisted with requirements analysis, technology selection, environment setup, troubleshooting and the initial database cycles. The Phase 02–05 extension (booking schema, auth, event CRUD, search, tests, refactoring and documentation) was generated and tested by ChatGPT with the supplied project archive. The original developer-operated commits remain unchanged; the new artifact commits are AI-authored and include the AI co-author trailer.

AI was used to design tests, propose interfaces and validations, write implementation and migration code, run available checks and document verification gaps. A non-deliverable email in the trailer avoids an unrelated GitHub identity collision.

### Reflection

The developer should add their own truthful reflection after independently reviewing, running and modifying the project. No personal contributions beyond the existing recorded work are claimed by this generated extension.

Preserve **every original assessment-related AI session** in `prompts/` or use permitted public share links, exactly as exported (only permitted privacy redactions). No invented or summarized conversation history is supplied. Screenshots and final submission documentation remain pending.
