# BoxOffice – Event Ticket Booking System

A full-stack event ticket booking app built as a TDD kata: a **NestJS + PostgreSQL** REST API with JWT auth and role-based access, and a **React + Tailwind** single-page app for browsing events, booking tickets, managing bookings and (for admins) managing events.

> **Why this stack?** TypeScript on both sides, NestJS's controller → service → repository structure (easy to keep SOLID), and PostgreSQL with real transactions so seats can never be oversold.

## Features

| Area | What you can do |
|---|---|
| **Accounts** | Register and log in (JWT). Public sign-up only creates regular users; the first admin comes from environment variables. |
| **Events** | List upcoming events; search by name, venue, category, date range and price range. Admins add, edit and delete events and add seats. |
| **Booking** | Book *N* tickets (whole number, 1 ≤ N ≤ seats left). The Book button is disabled for sold-out or already-started events. |
| **My bookings** | See your bookings with the price you paid; cancel (only your own, only before the event starts, only once). Cancelling returns the seats. |

## Architecture

```
React SPA (Vite, Tailwind) ──HTTP /api──▶ NestJS API ──▶ PostgreSQL
                                           │
        controllers  → HTTP only (DTO validation, status codes)
        services     → business rules (pure, unit-tested with fakes)
        repositories → ports (abstract classes) + TypeORM adapters
        Clock        → injectable "now" so time rules are deterministic
```

* **Single responsibility** – controllers translate HTTP, services hold rules, repositories persist.
* **Dependency inversion** – services depend on `EventRepository`, `BookingRepository`, `UserRepository`, `PasswordHasher` and `Clock` abstractions; tests use in-memory fakes, production uses TypeORM/bcrypt.
* **Open/closed** – domain errors carry a `kind`; one `DomainExceptionFilter` maps kinds to HTTP statuses, so a new rule adds an error class, not another `if` in a controller.
* **No oversell, ever** – seats are taken with one conditional SQL statement (`UPDATE … SET seats_available = seats_available - n WHERE seats_available >= n`) inside the booking transaction, plus a `CHECK (seats_available >= 0)` constraint. A concurrency e2e test fires 12 parallel bookings at 5 seats and asserts exactly 5 succeed.
* **Money** is stored as integer minor units (paise) and converted at the API boundary, so totals never have floating-point errors. A booking stores the unit price at booking time.

### Project layout

```
backend/   NestJS API  (src/auth, src/events, src/bookings, src/common, test/ = e2e specs + fakes)
frontend/  React SPA   (src/pages, src/components, src/api, src/lib)
docs/      test-report.md, screenshots/
prompts/   raw AI chat history (see "My AI Usage")
scripts/   gc.sh – commit helper that appends the AI co-author trailer
```

## Getting started

### Prerequisites
Node.js 22+, npm, and a PostgreSQL 14+ database (Docker is the quickest way).

### 1. Database
```bash
docker run --name ticket-db -e POSTGRES_USER=ticket -e POSTGRES_PASSWORD=ticket \
  -e POSTGRES_DB=ticket_dev -p 5432:5432 -d postgres:16
docker exec ticket-db psql -U ticket -c "CREATE DATABASE ticket_test"   # used by the test suite
```

### 2. Backend (http://localhost:3000)
```bash
cd backend
cp .env.example .env            # edit JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run start:dev               # creates the tables and seeds the admin account on first start
npm run seed:demo               # optional: loads six demo events (uses the admin from .env)
```

### 3. Frontend (http://localhost:5173)
```bash
cd frontend
npm install
npm run dev                     # Vite proxies /api to http://localhost:3000
```
Open http://localhost:5173, register a user, or log in with the admin from your `.env` (default `admin@example.com` / `Admin@12345`) to see **Manage events**.

### Everything in Docker
```bash
cp .env.example .env            # set JWT_SECRET
docker compose up --build       # web on http://localhost:8080
docker compose up --build --scale api=3   # nginx spreads /api across 3 API containers
```
Start with a single `api` container the first time: tables are created on boot and parallel first boots can race. For production use migrations instead of `synchronize`.

## API reference

All routes are under `/api`. Everything except register/login needs `Authorization: Bearer <token>`. Prices are in rupees (max 2 decimals).

| Method & path | Who | Notes |
|---|---|---|
| `POST /auth/register` | public | `{ name, email, password (≥8) }` → `{ accessToken, user }` |
| `POST /auth/login` | public | `{ email, password }` → `{ accessToken, user }` |
| `POST /events` | admin | `{ code, name, venue, category, startsAt, price, seatsAvailable }`; duplicate `code` → 409 |
| `GET /events` | user | upcoming events, soonest first |
| `GET /events/search` | user | `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` (all optional, combinable); upcoming events only; a date-only `dateTo` includes that whole day (UTC) |
| `GET /events/:id` | user | single event |
| `PUT /events/:id` | admin | partial update; changing to an existing code → 409; seats change via `add-seats` |
| `DELETE /events/:id` | admin | 409 while confirmed bookings exist |
| `POST /events/:id/add-seats` | admin | `{ "seats": 50 }` |
| `POST /events/:id/book` | user | `{ "tickets": 2 }` → booking with `totalPrice` |
| `GET /bookings/me` | user | my bookings (newest first) with the event and a `cancellable` flag |
| `POST /bookings/:id/cancel` | owner | 403 if not yours, 409 if already cancelled or the event started |

Categories: `concert`, `conference`, `sports`, `theatre`, `other`.

### Business rules and where they are enforced

| Rule | Enforced in | Tested by |
|---|---|---|
| Unique event code (create **and** update, case-insensitive) | `EventsService` + DB unique index | `events.service.spec`, `events.e2e-spec` |
| Tickets are a whole number ≥ 1 and ≤ seats; seats unchanged on failure | DTO, `BookingsService`, atomic SQL | `bookings.service.spec`, `bookings.e2e-spec` |
| No booking of past/started events (exactly-at-start counts as started) | `BookingsService` + `Clock` | both |
| Booking stores user, event, tickets, total (price at booking × tickets), time, status | `BookingsService`, `BookingEntity` | both |
| Cancel: owner only, before start, returns seats, never twice (also under concurrency) | `BookingsService` + conditional `UPDATE … WHERE status='CONFIRMED'` | both |

### Assumptions
* All `/events` and `/bookings` routes require login (the brief marks both groups *Protected*).
* Admin accounts are never created by public registration (a client cannot send its own role).
* Search and list only return **upcoming** events. Events can be created with any date; booking one whose date has passed is rejected.
* An event with confirmed bookings cannot be deleted (it would silently destroy customers' bookings). Cancel the bookings first.

## Testing & TDD

```bash
cd backend  && npm test            # 110 tests: unit (fakes) + e2e (real Postgres; TEST_DATABASE_URL optional)
cd backend  && npm run test:cov    # with coverage
cd frontend && npm test            # 50 tests: Vitest + React Testing Library
```

* Backend services are driven by unit tests against in-memory fakes; HTTP behaviour, search SQL, transactions and concurrency are covered by e2e tests that boot the real app against a real PostgreSQL database.
* The git history follows **Red → Green → Refactor**: look for pairs of `test: … (red)` and `feat: … (green)` commits, then `refactor:`.
* The frontend rules from the brief (disabled Book button, quantity validation, Cancel visibility) were also written test-first; the page-level tests were written alongside the pages.

**Test report:** [`docs/test-report.md`](docs/test-report.md) has the full output. Summary:

| Package | Tests | Coverage (statements / lines) |
|---|---|---|
| Backend | 110 passed (8 suites) | 96.4% / 97.4% |
| Frontend | 50 passed (8 files) | 53.1% / 52.0% – business logic and key components are covered; the admin forms and auth pages are not |

## Scaling notes
* The API is stateless (JWT, no server sessions), so it scales horizontally behind a load balancer – the compose file shows nginx doing this.
* Correctness under concurrency relies on the database (atomic conditional updates), not in-process locks, so multiple API replicas are safe.
* Indexes: `events(starts_at)`, `events(category)`, unique `events(code)`, `bookings(user_id)`, `bookings(event_id)`.
* Not done: pagination, rate limiting, migrations (the schema uses TypeORM `synchronize` for the kata), read replicas. The database is still a single PostgreSQL instance.

## Screenshots

### Normal user

| Login page | User signed in |
|---|---|
| ![Login page](docs/screenshots/Login.png) | ![User login](docs/screenshots/User-Login.png) |

| Wrong email or password | Events dashboard with search and filters |
|---|---|
| ![Invalid user id or password](docs/screenshots/Invalid-Userid-Pass.png) | ![User dashboard with search and filters](docs/screenshots/User-Dashboard-Search-Filter.png) |

| Booking seats | Sold-out event (Book button disabled) |
|---|---|
| ![Booking seats](docs/screenshots/Booking-seat.png) | ![Sold-out event](docs/screenshots/Sold-Out-Events-Tickets.png) |

| My bookings | Cancelling a booking |
|---|---|
| ![My bookings](docs/screenshots/My-Booking.png) | ![Cancel booking](docs/screenshots/Booking-Cancel.png) |

| Cancellation success |  |
|---|---|
| ![Cancellation success](docs/screenshots/Booking-Cancelation-Success.png) |  |

### Admin

| Admin login | Admin dashboard |
|---|---|
| ![Admin login](docs/screenshots/Admin-login.png) | ![Admin dashboard](docs/screenshots/Admin-Dashboard.png) |

| Manage events | Add event with date and time |
|---|---|
| ![Manage events](docs/screenshots/Admin-Manage-Events.png) | ![Add event](docs/screenshots/Add-Event-With-Date.png) |

| Add seats to an event |  |
|---|---|
| ![Add seats](docs/screenshots/Add-Seats-More.png) |  |

## My AI Usage

**Tool used:** Claude (Anthropic, via claude.ai chat). The full, unedited conversation(s) are in [`prompts/`](prompts/).

**How I used it**
* **Planning:** analysed the assessment brief, chose the stack, mapped each requirement to a milestone and agreed the red/green commit workflow.
* **Scaffolding:** generated the project configuration (Jest, Vite, Tailwind, Docker, nginx) and the commit helper that appends the AI co-author trailer.
* **Tests first:** Claude drafted the unit, e2e and component tests from the business rules in the brief; each was committed *failing* before the implementation.
* **Implementation:** Claude drafted the services, repositories, controllers, DTOs and React components against those tests.
* **Debugging:** tooling issues surfaced by the tests were fixed in follow-up commits (an ESM-only `@nestjs/mapped-types` release that Jest could not load, a `supertest` import style, and a frontend test that wrongly assumed a fixed clock).

Every AI-assisted commit carries a `Co-authored-by: Claude <noreply@anthropic.com>` trailer.

**Reflection** *(edit this so it reflects your own experience before submitting)*
* AI made the boilerplate and test scaffolding much faster, leaving more time for the decisions that matter: atomic seat accounting, an injectable clock and money-as-integers.
* Writing the rules as failing tests first gave the AI a precise target and made its mistakes visible immediately.
* The risk is accepting plausible code without understanding it, so each change was reviewed against the brief.
* Still to double-check by hand: schema migrations for production, a security review of the auth flow, and accessibility testing with a real screen reader.
