import request from 'supertest';
import {
  bearer,
  createTestApp,
  registerAdmin,
  registerUser,
  resetDatabase,
  TestContext,
} from './helpers/test-app';

const START = '2026-07-01T18:00:00.000Z'; // test clock starts at 2026-06-01T10:00Z

describe('Bookings API (e2e)', () => {
  let ctx: TestContext;
  let admin: { token: string };
  let alice: { token: string; user: { id: string } };
  let bob: { token: string; user: { id: string } };
  let event: { id: string };
  const http = () => request(ctx.app.getHttpServer());

  const createEvent = async (overrides: Record<string, unknown> = {}) =>
    (
      await http()
        .post('/api/events')
        .set(bearer(admin.token))
        .send({
          code: `EV-${Math.random().toString(36).slice(2, 8)}`,
          name: 'Rock Night',
          venue: 'City Arena',
          category: 'concert',
          startsAt: START,
          price: 250,
          seatsAvailable: 10,
          ...overrides,
        })
        .expect(201)
    ).body;

  const book = (token: string, eventId: string, tickets: unknown) =>
    http().post(`/api/events/${eventId}/book`).set(bearer(token)).send({ tickets });

  const seatsOf = async (eventId: string) =>
    (await http().get(`/api/events/${eventId}`).set(bearer(admin.token)).expect(200)).body.seatsAvailable;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  beforeEach(async () => {
    await resetDatabase(ctx.dataSource);
    ctx.clock.set(new Date('2026-06-01T10:00:00Z'));
    admin = await registerAdmin(ctx);
    alice = await registerUser(ctx.app, 'Alice');
    bob = await registerUser(ctx.app, 'Bob');
    event = await createEvent();
  });
  afterAll(() => ctx.app.close());

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores the total price and reduces the seats available', async () => {
      const res = await book(alice.token, event.id, 3).expect(201);

      expect(res.body).toMatchObject({
        id: expect.any(String),
        eventId: event.id,
        userId: alice.user.id,
        tickets: 3,
        unitPrice: 250,
        totalPrice: 750,
        status: 'CONFIRMED',
        bookedAt: '2026-06-01T10:00:00.000Z',
      });
      expect(await seatsOf(event.id)).toBe(7);
    });

    it('requires authentication', async () => {
      await http().post(`/api/events/${event.id}/book`).send({ tickets: 1 }).expect(401);
    });

    it.each([0, -1, 1.5, '2', null])('rejects tickets=%p with 400 and leaves seats unchanged', async (tickets) => {
      await book(alice.token, event.id, tickets).expect(400);
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('rejects a missing tickets field with 400', async () => {
      await http().post(`/api/events/${event.id}/book`).set(bearer(alice.token)).send({}).expect(400);
    });

    it('rejects more tickets than seats available with 409 and a clear message', async () => {
      const res = await book(alice.token, event.id, 11).expect(409);
      expect(res.body.message).toMatch(/only 10 seat/i);
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('reports a sold-out event with 409', async () => {
      await book(alice.token, event.id, 10).expect(201);
      const res = await book(bob.token, event.id, 1).expect(409);
      expect(res.body.message).toMatch(/sold out/i);
    });

    it('rejects booking an event that has already started', async () => {
      ctx.clock.set(new Date('2026-07-01T18:00:00Z'));
      const res = await book(alice.token, event.id, 1).expect(409);
      expect(res.body.message).toMatch(/already started/i);
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('404s for an unknown event and 400s for a malformed id', async () => {
      await book(alice.token, '6f1c2d3e-0000-4000-8000-000000000000', 1).expect(404);
      await book(alice.token, 'nope', 1).expect(400);
    });

    it('never oversells under concurrent requests', async () => {
      const scarce = await createEvent({ seatsAvailable: 5 });
      const responses = await Promise.all(
        Array.from({ length: 12 }, (_, i) => book(i % 2 ? alice.token : bob.token, scarce.id, 1)),
      );

      const statuses = responses.map((r) => r.status);
      expect(statuses.filter((s) => s === 201)).toHaveLength(5);
      expect(statuses.filter((s) => s === 409)).toHaveLength(7);
      expect(await seatsOf(scarce.id)).toBe(0);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('lists only my bookings with the event and a cancellable flag', async () => {
      await book(alice.token, event.id, 2).expect(201);
      await book(bob.token, event.id, 1).expect(201);

      const res = await http().get('/api/bookings/me').set(bearer(alice.token)).expect(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toMatchObject({
        tickets: 2,
        totalPrice: 500,
        status: 'CONFIRMED',
        cancellable: true,
        event: { id: event.id, name: 'Rock Night', venue: 'City Arena' },
      });
    });

    it('keeps the price paid even if the event price changes later', async () => {
      await book(alice.token, event.id, 2).expect(201);
      await http().put(`/api/events/${event.id}`).set(bearer(admin.token)).send({ price: 999 }).expect(200);

      const res = await http().get('/api/bookings/me').set(bearer(alice.token)).expect(200);
      expect(res.body[0]).toMatchObject({ unitPrice: 250, totalPrice: 500 });
    });

    it('marks bookings as not cancellable once the event has started', async () => {
      await book(alice.token, event.id, 1).expect(201);
      ctx.clock.set(new Date('2026-07-02T00:00:00Z'));
      const res = await http().get('/api/bookings/me').set(bearer(alice.token)).expect(200);
      expect(res.body[0].cancellable).toBe(false);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    const cancel = (token: string, id: string) => http().post(`/api/bookings/${id}/cancel`).set(bearer(token));

    it('cancels my booking and returns the tickets to the seats available', async () => {
      const booking = (await book(alice.token, event.id, 4).expect(201)).body;
      expect(await seatsOf(event.id)).toBe(6);

      const res = await cancel(alice.token, booking.id).expect(200);
      expect(res.body.status).toBe('CANCELLED');
      expect(await seatsOf(event.id)).toBe(10);
    });

    it("forbids cancelling someone else's booking with 403", async () => {
      const booking = (await book(alice.token, event.id, 4).expect(201)).body;
      await cancel(bob.token, booking.id).expect(403);
      expect(await seatsOf(event.id)).toBe(6);
    });

    it('rejects a second cancellation with 409 and does not return seats twice', async () => {
      const booking = (await book(alice.token, event.id, 4).expect(201)).body;
      await cancel(alice.token, booking.id).expect(200);
      await cancel(alice.token, booking.id).expect(409);
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('rejects cancelling after the event has started with 409', async () => {
      const booking = (await book(alice.token, event.id, 4).expect(201)).body;
      ctx.clock.set(new Date('2026-07-01T18:00:01Z'));
      const res = await cancel(alice.token, booking.id).expect(409);
      expect(res.body.message).toMatch(/started/i);
      expect(await seatsOf(event.id)).toBe(6);
    });

    it('404s for an unknown booking and 400s for a malformed id', async () => {
      await cancel(alice.token, '6f1c2d3e-0000-4000-8000-000000000000').expect(404);
      await cancel(alice.token, 'nope').expect(400);
    });

    it('does not double-return seats when cancelled concurrently', async () => {
      const booking = (await book(alice.token, event.id, 4).expect(201)).body;
      const results = await Promise.all([1, 2, 3].map(() => cancel(alice.token, booking.id)));
      expect(results.filter((r) => r.status === 200)).toHaveLength(1);
      expect(await seatsOf(event.id)).toBe(10);
    });
  });

  describe('deleting an event that has bookings', () => {
    it('is blocked while confirmed bookings exist and allowed after they are cancelled', async () => {
      const booking = (await book(alice.token, event.id, 1).expect(201)).body;
      await http().delete(`/api/events/${event.id}`).set(bearer(admin.token)).expect(409);

      await http().post(`/api/bookings/${booking.id}/cancel`).set(bearer(alice.token)).expect(200);
      await http().delete(`/api/events/${event.id}`).set(bearer(admin.token)).expect(204);
    });
  });
});
