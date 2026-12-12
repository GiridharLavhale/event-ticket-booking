import request from 'supertest';
import {
  bearer,
  createTestApp,
  registerAdmin,
  registerUser,
  resetDatabase,
  TestContext,
} from './helpers/test-app';

const eventBody = (overrides: Record<string, unknown> = {}) => ({
  code: 'rock-2026',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: '2026-07-01T18:00:00.000Z', // after the fixed test clock (2026-06-01T10:00Z)
  price: 499.99,
  seatsAvailable: 100,
  ...overrides,
});

describe('Events API (e2e)', () => {
  let ctx: TestContext;
  let admin: { token: string };
  let user: { token: string };
  const http = () => request(ctx.app.getHttpServer());

  const createEvent = async (overrides: Record<string, unknown> = {}) =>
    (await http().post('/api/events').set(bearer(admin.token)).send(eventBody(overrides)).expect(201)).body;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  beforeEach(async () => {
    await resetDatabase(ctx.dataSource);
    admin = await registerAdmin(ctx);
    user = await registerUser(ctx.app);
  });
  afterAll(() => ctx.app.close());

  describe('authentication', () => {
    it('rejects requests without a token with 401', async () => {
      await http().get('/api/events').expect(401);
    });

    it('rejects an invalid token with 401', async () => {
      await http().get('/api/events').set(bearer('not-a-jwt')).expect(401);
    });
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event (code normalised, price in major units)', async () => {
      const res = await http().post('/api/events').set(bearer(admin.token)).send(eventBody()).expect(201);
      expect(res.body).toMatchObject({
        id: expect.any(String),
        code: 'ROCK-2026',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'concert',
        startsAt: '2026-07-01T18:00:00.000Z',
        price: 499.99,
        seatsAvailable: 100,
      });
    });

    it('forbids regular users with 403', async () => {
      await http().post('/api/events').set(bearer(user.token)).send(eventBody()).expect(403);
    });

    it('rejects a duplicate event code with 409 and a clear message', async () => {
      await createEvent();
      const res = await http()
        .post('/api/events')
        .set(bearer(admin.token))
        .send(eventBody({ name: 'Another' }))
        .expect(409);
      expect(res.body.message).toMatch(/already exists/i);
    });

    it.each([
      ['missing name', { name: undefined }],
      ['negative price', { price: -1 }],
      ['unknown category', { category: 'circus' }],
      ['negative seats', { seatsAvailable: -5 }],
      ['fractional seats', { seatsAvailable: 2.5 }],
      ['invalid date', { startsAt: 'tomorrow-ish' }],
    ])('rejects %s with 400', async (_label, overrides) => {
      await http().post('/api/events').set(bearer(admin.token)).send(eventBody(overrides)).expect(400);
    });
  });

  describe('GET /api/events and /api/events/:id', () => {
    it('lists only upcoming events, soonest first', async () => {
      await createEvent({ code: 'LATE', startsAt: '2026-09-01T10:00:00.000Z' });
      await createEvent({ code: 'SOON', startsAt: '2026-07-01T10:00:00.000Z' });
      await createEvent({ code: 'PAST', startsAt: '2026-05-01T10:00:00.000Z' });

      const res = await http().get('/api/events').set(bearer(user.token)).expect(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATE']);
    });

    it('returns a single event, 404 for unknown and 400 for a malformed id', async () => {
      const event = await createEvent();
      await http().get(`/api/events/${event.id}`).set(bearer(user.token)).expect(200);
      await http().get('/api/events/6f1c2d3e-0000-4000-8000-000000000000').set(bearer(user.token)).expect(404);
      await http().get('/api/events/not-a-uuid').set(bearer(user.token)).expect(400);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await createEvent({ code: 'A1', name: 'Rock Night', venue: 'City Arena', category: 'concert', startsAt: '2026-07-01T18:00:00.000Z', price: 500 });
      await createEvent({ code: 'B2', name: 'Tech Summit', venue: 'Expo Center', category: 'conference', startsAt: '2026-07-15T09:00:00.000Z', price: 1500 });
      await createEvent({ code: 'C3', name: 'Derby Day', venue: 'City Stadium', category: 'sports', startsAt: '2026-08-01T15:00:00.000Z', price: 250 });
      await createEvent({ code: 'D4', name: 'Old Show', venue: 'City Arena', category: 'theatre', startsAt: '2026-05-01T19:00:00.000Z', price: 100 });
    });

    const search = async (query: string) =>
      (await http().get(`/api/events/search?${query}`).set(bearer(user.token)).expect(200)).body.map(
        (e: { code: string }) => e.code,
      );

    it('searches by name (partial, case-insensitive)', async () => {
      expect(await search('name=SUMMIT')).toEqual(['B2']);
      expect(await search('name=ock')).toEqual(['A1']);
    });

    it('searches by venue', async () => {
      expect(await search('venue=city')).toEqual(['A1', 'C3']);
    });

    it('searches by category', async () => {
      expect(await search('category=sports')).toEqual(['C3']);
    });

    it('searches by date range, treating a date-only dateTo as the end of that day', async () => {
      expect(await search('dateFrom=2026-07-10&dateTo=2026-07-31')).toEqual(['B2']);
      expect(await search('dateFrom=2026-07-15&dateTo=2026-07-15')).toEqual(['B2']);
    });

    it('searches by price range (inclusive)', async () => {
      expect(await search('minPrice=300&maxPrice=1000')).toEqual(['A1']);
      expect(await search('minPrice=250&maxPrice=500')).toEqual(['A1', 'C3']);
    });

    it('combines filters', async () => {
      expect(await search('venue=city&maxPrice=300')).toEqual(['C3']);
    });

    it('never returns events that already started', async () => {
      expect(await search('name=old')).toEqual([]);
    });

    it('rejects an inverted price range or malformed filter with 400', async () => {
      await http().get('/api/events/search?minPrice=50&maxPrice=10').set(bearer(user.token)).expect(400);
      await http().get('/api/events/search?minPrice=abc').set(bearer(user.token)).expect(400);
      await http().get('/api/events/search?category=circus').set(bearer(user.token)).expect(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update details, keeping the same code allowed', async () => {
      const event = await createEvent();
      const res = await http()
        .put(`/api/events/${event.id}`)
        .set(bearer(admin.token))
        .send({ code: 'ROCK-2026', venue: 'Dome', price: 650 })
        .expect(200);
      expect(res.body).toMatchObject({ venue: 'Dome', price: 650, code: 'ROCK-2026' });
    });

    it('rejects a code used by another event with 409', async () => {
      await createEvent({ code: 'TAKEN' });
      const other = await createEvent({ code: 'OTHER' });
      await http().put(`/api/events/${other.id}`).set(bearer(admin.token)).send({ code: 'taken' }).expect(409);
    });

    it('forbids regular users, 404s unknown events, and refuses to edit seats here', async () => {
      const event = await createEvent();
      await http().put(`/api/events/${event.id}`).set(bearer(user.token)).send({ venue: 'X' }).expect(403);
      await http().put('/api/events/6f1c2d3e-0000-4000-8000-000000000000').set(bearer(admin.token)).send({ venue: 'X' }).expect(404);
      await http().put(`/api/events/${event.id}`).set(bearer(admin.token)).send({ seatsAvailable: 5 }).expect(400);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const event = await createEvent();
      await http().delete(`/api/events/${event.id}`).set(bearer(admin.token)).expect(204);
      await http().get(`/api/events/${event.id}`).set(bearer(user.token)).expect(404);
    });

    it('forbids regular users and 404s unknown events', async () => {
      const event = await createEvent();
      await http().delete(`/api/events/${event.id}`).set(bearer(user.token)).expect(403);
      await http().delete('/api/events/6f1c2d3e-0000-4000-8000-000000000000').set(bearer(admin.token)).expect(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('lets an admin add seats', async () => {
      const event = await createEvent({ seatsAvailable: 10 });
      const res = await http().post(`/api/events/${event.id}/add-seats`).set(bearer(admin.token)).send({ seats: 50 }).expect(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it('forbids regular users', async () => {
      const event = await createEvent();
      await http().post(`/api/events/${event.id}/add-seats`).set(bearer(user.token)).send({ seats: 5 }).expect(403);
    });

    it.each([0, -3, 1.5, '5'])('rejects %p seats with 400', async (seats) => {
      const event = await createEvent();
      await http().post(`/api/events/${event.id}/add-seats`).set(bearer(admin.token)).send({ seats }).expect(400);
    });

    it('404s for an unknown event', async () => {
      await http().post('/api/events/6f1c2d3e-0000-4000-8000-000000000000/add-seats').set(bearer(admin.token)).send({ seats: 5 }).expect(404);
    });
  });
});
