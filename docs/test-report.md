# Test report

Generated on 2026-12-13 09:33 UTC with `npm run test:cov` in each package (backend tests run against a real PostgreSQL database).

## Backend (Jest, unit + e2e)
```
PASS test/events.e2e-spec.ts (5.321 s)
  Events API (e2e)
    authentication
      ✓ rejects requests without a token with 401 (105 ms)
      ✓ rejects an invalid token with 401 (28 ms)
    POST /api/events
      ✓ lets an admin create an event (code normalised, price in major units) (33 ms)
      ✓ forbids regular users with 403 (25 ms)
      ✓ rejects a duplicate event code with 409 and a clear message (31 ms)
      ✓ rejects missing name with 400 (28 ms)
      ✓ rejects negative price with 400 (33 ms)
      ✓ rejects unknown category with 400 (21 ms)
      ✓ rejects negative seats with 400 (30 ms)
      ✓ rejects fractional seats with 400 (27 ms)
      ✓ rejects invalid date with 400 (25 ms)
    GET /api/events and /api/events/:id
      ✓ lists only upcoming events, soonest first (53 ms)
      ✓ returns a single event, 404 for unknown and 400 for a malformed id (37 ms)
    GET /api/events/search
      ✓ searches by name (partial, case-insensitive) (59 ms)
      ✓ searches by venue (50 ms)
      ✓ searches by category (50 ms)
      ✓ searches by date range, treating a date-only dateTo as the end of that day (58 ms)
      ✓ searches by price range (inclusive) (58 ms)
      ✓ combines filters (45 ms)
      ✓ never returns events that already started (44 ms)
      ✓ rejects an inverted price range or malformed filter with 400 (55 ms)
    PUT /api/events/:id
      ✓ lets an admin update details, keeping the same code allowed (34 ms)
      ✓ rejects a code used by another event with 409 (39 ms)
      ✓ forbids regular users, 404s unknown events, and refuses to edit seats here (41 ms)
    DELETE /api/events/:id
      ✓ lets an admin delete an event (37 ms)
      ✓ forbids regular users and 404s unknown events (37 ms)
    POST /api/events/:id/add-seats
      ✓ lets an admin add seats (30 ms)
      ✓ forbids regular users (28 ms)
      ✓ rejects 0 seats with 400 (28 ms)
      ✓ rejects -3 seats with 400 (33 ms)
      ✓ rejects 1.5 seats with 400 (28 ms)
      ✓ rejects "5" seats with 400 (35 ms)
      ✓ 404s for an unknown event (29 ms)
PASS test/bookings.e2e-spec.ts
  Bookings API (e2e)
    POST /api/events/:id/book
      ✓ books tickets, stores the total price and reduces the seats available (92 ms)
      ✓ requires authentication (38 ms)
      ✓ rejects tickets=0 with 400 and leaves seats unchanged (38 ms)
      ✓ rejects tickets=-1 with 400 and leaves seats unchanged (41 ms)
      ✓ rejects tickets=1.5 with 400 and leaves seats unchanged (49 ms)
      ✓ rejects tickets="2" with 400 and leaves seats unchanged (37 ms)
      ✓ rejects tickets=null with 400 and leaves seats unchanged (36 ms)
      ✓ rejects a missing tickets field with 400 (36 ms)
      ✓ rejects more tickets than seats available with 409 and a clear message (41 ms)
      ✓ reports a sold-out event with 409 (46 ms)
      ✓ rejects booking an event that has already started (42 ms)
      ✓ 404s for an unknown event and 400s for a malformed id (36 ms)
      ✓ never oversells under concurrent requests (157 ms)
    GET /api/bookings/me
      ✓ lists only my bookings with the event and a cancellable flag (51 ms)
      ✓ keeps the price paid even if the event price changes later (49 ms)
      ✓ marks bookings as not cancellable once the event has started (42 ms)
    POST /api/bookings/:id/cancel
      ✓ cancels my booking and returns the tickets to the seats available (52 ms)
      ✓ forbids cancelling someone else's booking with 403 (59 ms)
      ✓ rejects a second cancellation with 409 and does not return seats twice (49 ms)
      ✓ rejects cancelling after the event has started with 409 (46 ms)
      ✓ 404s for an unknown booking and 400s for a malformed id (37 ms)
      ✓ does not double-return seats when cancelled concurrently (66 ms)
    deleting an event that has bookings
      ✓ is blocked while confirmed bookings exist and allowed after they are cancelled (58 ms)
PASS test/auth.e2e-spec.ts
  Auth API (e2e)
    POST /api/auth/register
      ✓ creates a user and returns a token without exposing the password hash (47 ms)
      ✓ rejects an invalid email and a short password with 400 (8 ms)
      ✓ rejects a duplicate email with 409 (14 ms)
      ✓ does not allow a client to choose its own role (6 ms)
    POST /api/auth/login
      ✓ returns a token for valid credentials (15 ms)
      ✓ returns 401 for a wrong password (16 ms)
      ✓ returns 401 for an unknown email (13 ms)
PASS src/events/events.service.spec.ts
  EventsService
    create
      ✓ stores the code normalised and the price in minor units (1 ms)
      ✓ rejects a duplicate event code (case-insensitive) (1 ms)
    listUpcoming
      ✓ returns only events that have not started yet
    search
      ✓ converts the price range to minor units and passes the current time (1 ms)
      ✓ rejects an inverted price range
      ✓ rejects an inverted date range
    update
      ✓ fails for an unknown event (1 ms)
      ✓ rejects a code that belongs to a different event
      ✓ allows an event to keep its own code and updates other fields
    remove
      ✓ fails for an unknown event
      ✓ refuses to delete an event that has confirmed bookings
      ✓ deletes an event without confirmed bookings
    addSeats
      ✓ increases the seats available
      ✓ rejects 0 seats
      ✓ rejects -5 seats
      ✓ rejects 2.5 seats (1 ms)
      ✓ fails for an unknown event
PASS src/auth/auth.service.spec.ts
  AuthService
    register
      ✓ creates a USER with a hashed password and returns a token (17 ms)
      ✓ normalises the email to lower case (1 ms)
      ✓ rejects an email that is already registered
    login
      ✓ returns a token for valid credentials (1 ms)
      ✓ rejects a wrong password (1 ms)
      ✓ rejects an unknown email with the same error (no user enumeration)
PASS src/bookings/bookings.service.spec.ts
  BookingsService
    book
      ✓ stores a confirmed booking with a price snapshot and reduces seats (1 ms)
      ✓ keeps the booked price even if the event price changes later (1 ms)
      ✓ rejects 0 tickets and leaves seats unchanged
      ✓ rejects -1 tickets and leaves seats unchanged (1 ms)
      ✓ rejects 1.5 tickets and leaves seats unchanged
      ✓ rejects NaN tickets and leaves seats unchanged
      ✓ rejects more tickets than seats available and leaves seats unchanged (9 ms)
      ✓ allows booking exactly the remaining seats, then reports sold out (1 ms)
      ✓ rejects booking an event that has already started
      ✓ rejects an unknown event (1 ms)
    cancel
      ✓ lets the owner cancel and returns the tickets to the seats available
      ✓ forbids cancelling someone else's booking
      ✓ does not allow cancelling twice and does not return seats twice (1 ms)
      ✓ does not allow cancelling once the event has started
      ✓ fails for an unknown booking (2 ms)
    listMine
      ✓ returns only the user's bookings and flags which can still be cancelled (1 ms)
      ✓ marks bookings as not cancellable once the event started
PASS src/auth/admin-seeder.spec.ts
  AdminSeeder
    ✓ creates the configured admin when it does not exist yet (1 ms)
    ✓ does nothing when the admin already exists
    ✓ does nothing when no admin credentials are configured
    ✓ tolerates another replica creating the admin at the same moment (1 ms)
PASS src/common/money.spec.ts
  money helpers
    ✓ converts major units to integer minor units without float drift
    ✓ converts minor units back to major units
    ✓ multiplies unit price by ticket count in minor units
--------------------------------|---------|----------|---------|---------|-------------------
File                            | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
--------------------------------|---------|----------|---------|---------|-------------------
All files                       |   96.36 |    82.72 |   96.33 |   97.41 |                   
 src                            |     100 |      100 |     100 |     100 |                   
  app.setup.ts                  |     100 |      100 |     100 |     100 |                   
 src/auth                       |   96.55 |     91.3 |   96.15 |   96.63 |                   
  admin-seeder.ts               |   95.83 |      100 |     100 |   94.73 | 37                
  auth.controller.ts            |     100 |      100 |     100 |     100 |                   
  auth.decorators.ts            |     100 |      100 |     100 |     100 |                   
  auth.service.ts               |     100 |      100 |     100 |     100 |                   
  jwt-auth.guard.ts             |     100 |      100 |     100 |     100 |                   
  password-hasher.ts            |     100 |        0 |     100 |     100 | 10                
  roles.guard.ts                |     100 |      100 |     100 |     100 |                   
  typeorm-user.repository.ts    |   78.94 |        0 |      75 |   81.25 | 21,29-30          
  user.entity.ts                |     100 |      100 |     100 |     100 |                   
  user.repository.ts            |     100 |      100 |     100 |     100 |                   
 src/auth/dto                   |     100 |      100 |     100 |     100 |                   
  auth.dto.ts                   |     100 |      100 |     100 |     100 |                   
 src/bookings                   |     100 |      100 |     100 |     100 |                   
  booking.entity.ts             |     100 |      100 |     100 |     100 |                   
  booking.mapper.ts             |     100 |      100 |     100 |     100 |                   
  booking.repository.ts         |     100 |      100 |     100 |     100 |                   
  bookings.controller.ts        |     100 |      100 |     100 |     100 |                   
  bookings.service.ts           |     100 |      100 |     100 |     100 |                   
  typeorm-booking.repository.ts |     100 |      100 |     100 |     100 |                   
 src/bookings/dto               |     100 |      100 |     100 |     100 |                   
  booking.dto.ts                |     100 |      100 |     100 |     100 |                   
 src/common                     |   96.66 |       40 |   91.66 |   95.74 |                   
  clock.ts                      |   66.66 |      100 |       0 |   66.66 | 8                 
  db-errors.ts                  |   66.66 |        0 |       0 |      50 | 3                 
  domain-exception.filter.ts    |     100 |      100 |     100 |     100 |                   
  errors.ts                     |     100 |      100 |     100 |     100 |                   
  money.ts                      |     100 |      100 |     100 |     100 |                   
 src/config                     |      80 |    68.75 |     100 |     100 |                   
  app-config.ts                 |      80 |    68.75 |     100 |     100 | 13,17-18,20       
 src/events                     |   93.87 |    83.33 |     100 |   96.58 |                   
  event.entity.ts               |     100 |      100 |     100 |     100 |                   
  event.mapper.ts               |     100 |      100 |     100 |     100 |                   
  event.model.ts                |     100 |      100 |     100 |     100 |                   
  event.repository.ts           |     100 |      100 |     100 |     100 |                   
  events.controller.ts          |     100 |      100 |     100 |     100 |                   
  events.service.ts             |   94.54 |    89.28 |     100 |     100 | 96,98-99          
  typeorm-event.repository.ts   |      88 |    71.42 |     100 |   89.47 | 32-33,42-43       
 src/events/dto                 |   94.73 |    66.66 |   83.33 |   97.29 |                   
  event.dto.ts                  |   94.73 |    66.66 |   83.33 |   97.29 | 50                
--------------------------------|---------|----------|---------|---------|-------------------
Test Suites: 8 passed, 8 total
Tests:       110 passed, 110 total
Snapshots:   0 total
Time:        8.197 s, estimated 10 s
Ran all test suites.
```

## Frontend (Vitest + React Testing Library)
```
 RUN  v5.1.2 /home/claude/event-ticket-booking/frontend
      Coverage enabled with v8
 ✓ src/pages/EventsPage.test.tsx > EventsPage > shows the upcoming events 143ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > searches by name after the user stops typing 383ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > shows a helpful message when nothing matches 355ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > books tickets through the dialog and confirms with a message 61ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > keeps the dialog open and explains when the server rejects the booking 89ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > shows an error when events cannot be loaded 7ms
 ✓ src/components/BookModal.test.tsx > BookModal > starts at one ticket and shows the total 71ms
 ✓ src/components/BookModal.test.tsx > BookModal > updates the total when the quantity changes 41ms
 ✓ src/components/BookModal.test.tsx > BookModal > supports the plus and minus buttons within the limits 95ms
 ✓ src/components/BookModal.test.tsx > BookModal > blocks confirming 0 tickets 39ms
 ✓ src/components/BookModal.test.tsx > BookModal > blocks confirming -2 tickets 36ms
 ✓ src/components/BookModal.test.tsx > BookModal > blocks confirming 1.5 tickets 31ms
 ✓ src/components/BookModal.test.tsx > BookModal > blocks confirming more tickets than seats and says how many are left 34ms
 ✓ src/components/BookModal.test.tsx > BookModal > confirms with the chosen number of tickets 39ms
 ✓ src/components/BookModal.test.tsx > BookModal > shows the server error when booking fails 32ms
 ✓ src/components/BookingCard.test.tsx > BookingCard > shows the booking summary 94ms
 ✓ src/components/BookingCard.test.tsx > BookingCard > offers Cancel on a booking that can still be cancelled, with a confirmation step 40ms
 ✓ src/components/BookingCard.test.tsx > BookingCard > lets the user back out of a cancellation 33ms
 ✓ src/components/BookingCard.test.tsx > BookingCard > hides Cancel for an already cancelled booking 3ms
 ✓ src/components/BookingCard.test.tsx > BookingCard > hides Cancel once the event has started 3ms
 ✓ src/components/EventCard.test.tsx > EventCard > shows the event details and price 109ms
 ✓ src/components/EventCard.test.tsx > EventCard > lets the user start booking an available event 25ms
 ✓ src/components/EventCard.test.tsx > EventCard > disables the Book button when the event is sold out 5ms
 ✓ src/components/EventCard.test.tsx > EventCard > disables the Book button when the event has already started 4ms
 ✓ src/components/EventCard.test.tsx > EventCard > warns when only a few seats remain 4ms
 ✓ src/auth/guards.test.tsx > route guards > sends signed-out visitors to the login page 30ms
 ✓ src/auth/guards.test.tsx > route guards > lets a signed-in user see protected pages 3ms
 ✓ src/auth/guards.test.tsx > route guards > keeps regular users out of the admin page 3ms
 ✓ src/auth/guards.test.tsx > route guards > lets admins into the admin page 2ms
 ✓ src/api/client.test.ts > api client > sends the bearer token and JSON body 5ms
 ✓ src/api/client.test.ts > api client > builds the search query from only the filters that are set 1ms
 ✓ src/api/client.test.ts > api client > joins validation messages from the server into one readable error 2ms
 ✓ src/api/client.test.ts > api client > exposes the status code on ApiError 1ms
 ✓ src/api/client.test.ts > api client > treats 204 as success with no body 0ms
 ✓ src/api/client.test.ts > api client > signs the user out when a request made with a token returns 401 1ms
 ✓ src/api/client.test.ts > api client > does not trigger sign-out for a failed login (no token yet) 1ms
 ✓ src/api/client.test.ts > api client > reports a network failure in plain language 0ms
 ✓ src/lib/eventStatus.test.ts > event status rules > treats an event whose start time has passed (or is exactly now) as started 2ms
 ✓ src/lib/eventStatus.test.ts > event status rules > is sold out when no seats remain 0ms
 ✓ src/lib/eventStatus.test.ts > event status rules > reports why booking is blocked, with "started" taking priority 0ms
 ✓ src/lib/eventStatus.test.ts > validateTicketCount > accepts whole numbers from 1 up to the seats available 0ms
 ✓ src/lib/eventStatus.test.ts > validateTicketCount > rejects %p 0ms
 ✓ src/lib/eventStatus.test.ts > validateTicketCount > rejects %p 0ms
 ✓ src/lib/eventStatus.test.ts > validateTicketCount > rejects %p 0ms
 ✓ src/lib/eventStatus.test.ts > validateTicketCount > rejects %p 0ms
 ✓ src/lib/eventStatus.test.ts > validateTicketCount > rejects more tickets than seats and says how many are left 0ms
 ✓ src/lib/eventStatus.test.ts > calculateTotal > multiplies without floating point drift 0ms
 ✓ src/lib/format.test.ts > formatting helpers > formats prices as Indian rupees 2ms
 ✓ src/lib/format.test.ts > formatting helpers > formats an ISO date-time for people 0ms
 ✓ src/lib/format.test.ts > formatting helpers > round-trips between ISO and <input type="datetime-local"> values 0ms
 Test Files  8 passed (8)
      Tests  50 passed (50)
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   53.08 |     47.5 |      50 |   52.01 |                   
 src               |       0 |      100 |       0 |       0 |                   
  App.tsx          |       0 |      100 |       0 |       0 | 10                
 src/api           |    87.8 |     91.3 |   68.42 |   88.57 |                   
  client.ts        |    87.5 |     91.3 |   68.42 |   88.23 | 55,61,63,67       
  types.ts         |     100 |      100 |     100 |     100 |                   
 src/auth          |   70.58 |    68.75 |   66.66 |   76.66 |                   
  AuthContext.tsx  |   65.51 |    58.33 |      60 |      72 | 22,34-37,47-48    
  guards.tsx       |     100 |      100 |     100 |     100 |                   
 src/components    |   56.14 |    46.66 |   53.65 |   57.14 |                   
  ...eatsModal.tsx |       0 |        0 |       0 |       0 | 14-38             
  BookModal.tsx    |   95.23 |    93.75 |     100 |     100 | 30                
  BookingCard.tsx  |     100 |    92.85 |     100 |     100 | 37                
  EventCard.tsx    |     100 |      100 |     100 |     100 |                   
  ...FormModal.tsx |       0 |        0 |       0 |       0 | 16-82             
  Layout.tsx       |       0 |        0 |       0 |       0 | 5-10              
  Modal.tsx        |     100 |       50 |     100 |     100 | 12-20             
  Toast.tsx        |      80 |    66.66 |   55.55 |     100 | 25                
  ui.ts            |     100 |      100 |     100 |     100 |                   
 src/lib           |     100 |    89.47 |     100 |     100 |                   
  errors.ts        |     100 |       75 |     100 |     100 | 3                 
  eventStatus.ts   |     100 |    92.85 |     100 |     100 | 20                
  format.ts        |     100 |      100 |     100 |     100 |                   
  useDebounced.ts  |     100 |      100 |     100 |     100 |                   
 src/pages         |   25.34 |       25 |   24.07 |   22.22 |                   
  AdminPage.tsx    |       0 |        0 |       0 |       0 | 19-114            
  AuthPages.tsx    |       0 |        0 |       0 |       0 | 8-98              
  EventsPage.tsx   |      74 |    54.76 |      52 |   71.79 | 52,58-93,113      
  ...kingsPage.tsx |       0 |        0 |       0 |       0 | 10-47             
-------------------|---------|----------|---------|---------|-------------------
```
