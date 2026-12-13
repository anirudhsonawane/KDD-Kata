# Ticketly — Your Ticket Booking Companion

A full-stack Event Ticket Booking System developed for the **Incubyte Software Craftsperson Apprenticeship Assessment**, following Test-Driven Development (TDD).

Ticketly focuses on secure authentication, reliable ticket booking, concurrent inventory management and a modern customer experience.

## Project Status

**Current milestone:** Phase 08.2 — Frontend Design System

| Test Suite             |     Passing |
| ---------------------- | ----------: |
| Database & Integration |       20/20 |
| Backend API            |       51/51 |
| Frontend               |     116/116 |
| **Total**              | **187/187** |

TypeScript verification, production builds and frontend lint checks have passed.

## Features

### Implemented

- Customer registration and JWT authentication
- Role-based authorization
- Administrator event CRUD operations
- Event search and filtering
- Transactional ticket booking
- Concurrent booking and overselling protection
- Administrator seat additions
- Customer booking history
- Transactional booking cancellation
- Automatic inventory restoration
- Reusable frontend design system
- Responsive development showcase

### In Progress

- Customer authentication interface
- Frontend API integration
- Customer booking interface
- Administrator dashboard

## Technology Stack

| Layer          | Technologies                                                  |
| -------------- | ------------------------------------------------------------- |
| Frontend       | React, TypeScript, Vite, Tailwind CSS                         |
| Backend        | Node.js, Express, TypeScript                                  |
| Database       | PostgreSQL, Prisma ORM                                        |
| Authentication | JWT, bcryptjs                                                 |
| Validation     | Zod                                                           |
| Testing        | Vitest, Supertest, React Testing Library, Node.js Test Runner |
| Infrastructure | Docker, Docker Compose                                        |

## Architecture

```mermaid
flowchart LR
    A[React Frontend] -. Planned Integration .-> B[Express API]
    B --> C[Business Logic]
    C --> D[Prisma ORM]
    D --> E[PostgreSQL]
```

Ticket booking, cancellation and seat additions use PostgreSQL transactions and row-level locking to preserve inventory consistency.

Monetary values are stored as integer paise to avoid floating-point rounding errors.

## Project Structure

```text
KDD-Kata/
├── backend/
│   ├── prisma/
│   ├── src/
│   └── tests/
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── dev/
│       ├── styles/
│       ├── types/
│       └── utils/
├── brandKit/
├── prompts/
├── reports/
├── compose.yaml
└── README.md
```

## Getting Started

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

### 2. Start PostgreSQL

```bash
cp .env.example .env
docker compose up -d --wait
```

Ensure the development and dedicated test databases are available.

### 3. Configure the Backend

```bash
cd backend
npm ci
cp .env.example .env
```

Configure the database URLs and a secure JWT secret in `.env`.

```bash
npm run db:validate
npm run db:deploy
npm run db:generate
npm run dev
```

Backend: http://localhost:8000

### 4. Start the Frontend

Open another terminal from the repository root.

```bash
cd frontend
npm ci
npm run dev
```

Frontend: http://localhost:5173

The current frontend showcase uses fictional event data and simulated authentication. Real API integration is in progress.

## API Endpoints

| Method | Endpoint                    | Access        |
| ------ | --------------------------- | ------------- |
| POST   | `/api/auth/register`        | Public        |
| POST   | `/api/auth/login`           | Public        |
| GET    | `/api/events`               | Authenticated |
| GET    | `/api/events/search`        | Authenticated |
| POST   | `/api/events`               | Admin         |
| PUT    | `/api/events/:id`           | Admin         |
| DELETE | `/api/events/:id`           | Admin         |
| POST   | `/api/events/:id/book`      | Authenticated |
| POST   | `/api/events/:id/add-seats` | Admin         |
| GET    | `/api/bookings`             | Authenticated |
| POST   | `/api/bookings/:id/cancel`  | Booking owner |

## Testing

Before running backend tests, configure `TEST_DATABASE_URL` and apply migrations to the dedicated test database.

```bash
cd backend
DATABASE_URL="$(node --env-file=.env -p 'process.env.TEST_DATABASE_URL')" npm run db:deploy

npm test
npm run typecheck
npm run build
```

Frontend verification:

```bash
cd frontend
npm test
npm run typecheck
npm run build
npm run lint
```

### Test-Driven Development

```mermaid
flowchart LR
    A[RED] --> B[GREEN]
    B --> C[REFACTOR]
    C --> A
```

Tests define expected behaviour before implementation. Regression tests are executed after changes to preserve existing functionality.

The Git history documents incremental implementation, testing, fixes and refactoring.

## Design System

Ticketly follows a Neo Brutalist visual identity with bold typography, sharp borders, offset shadows and reusable accessible components.

| Colour  | Hex     |
| ------- | ------- |
| Accent  | #D8F64A |
| Ink     | #20251D |
| Paper   | #F5F3E9 |
| Surface | #FFFDF5 |

Brand guidelines are available in `brandKit/`.

## Development Roadmap

- [x] Development environment
- [x] Database schema
- [x] Authentication and authorization
- [x] Event CRUD
- [x] Search and filtering
- [x] Transactional ticket booking
- [x] Booking history and cancellation
- [ ] Customer interface — In progress
- [ ] Administrator interface
- [ ] End-to-end testing
- [ ] Final documentation and submission

## Known Limitations

- Real frontend API integration is pending.
- Browser-level responsive and accessibility verification is pending.
- Booking history does not yet include embedded event metadata.
- Absolute inventory replacement requires further concurrency review.
- Payment processing and refunds are outside the current implementation.
- Production deployment and load testing are pending.

## My AI Usage

ChatGPT was used extensively throughout development for architecture planning, test design, implementation, debugging, refactoring, UI/UX design and documentation.

AI-generated code was applied locally, tested and committed by the developer. AI-assisted implementation and original attribution are disclosed rather than represented as entirely independent work.

Assessment-related AI conversation history is retained separately in accordance with the submission requirements.

## Developer

**Anirudh Sonawane**

Incubyte Software Craftsperson Apprenticeship Assessment.

[GitHub](https://github.com/anirudhsonawane)

## Application Screenshots

Screenshots captured directly from the running Ticketly
application using Playwright and isolated test data.

### Authentication

| Login | Registration |
| --- | --- |
| ![Login](docs/screenshots/desktop/01-login.png) | ![Registration](docs/screenshots/desktop/02-registration.png) |

### Event Discovery

| Browse Events | Search and Filter |
| --- | --- |
| ![Events](docs/screenshots/desktop/03-event-discovery.png) | ![Search](docs/screenshots/desktop/04-event-search.png) |

### Ticket Booking

| Event Details | Booking Confirmation |
| --- | --- |
| ![Event Details](docs/screenshots/desktop/05-event-details.png) | ![Confirmation](docs/screenshots/desktop/06-booking-confirmation.png) |

### Booking History

![Booking History](docs/screenshots/desktop/07-my-bookings.png)

### Administrator Dashboard

![Administrator Dashboard](docs/screenshots/desktop/08-admin-dashboard.png)

| Create Event | Inventory Management |
| --- | --- |
| ![Create Event](docs/screenshots/desktop/09-create-event.png) | ![Inventory](docs/screenshots/desktop/10-inventory-management.png) |

### Mobile Experience

| Event Discovery | Booking Confirmation |
| --- | --- |
| <img src="docs/screenshots/mobile/11-mobile-discovery.png" width="300" alt="Mobile event discovery"> | <img src="docs/screenshots/mobile/12-mobile-booking.png" width="300" alt="Mobile booking confirmation"> |
