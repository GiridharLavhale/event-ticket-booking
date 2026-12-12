import { FixedClock } from '../../test/fakes/fixed-clock';
import { InMemoryBookingRepository } from '../../test/fakes/in-memory-booking.repository';
import { InMemoryEventRepository } from '../../test/fakes/in-memory-event.repository';
import {
  BookingAlreadyCancelledError,
  BookingNotFoundError,
  CancellationWindowClosedError,
  EventAlreadyStartedError,
  EventNotFoundError,
  InsufficientSeatsError,
  InvalidTicketCountError,
  NotBookingOwnerError,
} from '../common/errors';
import { Event } from '../events/event.model';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  let events: InMemoryEventRepository;
  let bookings: InMemoryBookingRepository;
  let clock: FixedClock; // 2026-06-01T10:00Z
  let service: BookingsService;
  let event: Event;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    bookings = new InMemoryBookingRepository(events);
    clock = new FixedClock();
    service = new BookingsService(bookings, events, clock);
    event = await events.create({
      code: 'ROCK-1',
      name: 'Rock Night',
      venue: 'Arena',
      category: 'concert',
      startsAt: new Date('2026-07-01T18:00:00Z'),
      priceMinor: 25000,
      seatsAvailable: 10,
    });
  });

  describe('book', () => {
    it('stores a confirmed booking with a price snapshot and reduces seats', async () => {
      const booking = await service.book('user-1', event.id, 3);

      expect(booking).toMatchObject({
        userId: 'user-1',
        eventId: event.id,
        tickets: 3,
        unitPriceMinor: 25000,
        totalPriceMinor: 75000,
        status: 'CONFIRMED',
        bookedAt: clock.now(),
      });
      expect(event.seatsAvailable).toBe(7);
    });

    it('keeps the booked price even if the event price changes later', async () => {
      const booking = await service.book('user-1', event.id, 2);
      await events.update(event.id, { priceMinor: 99900 });
      const [stored] = await service.listMine('user-1');
      expect(stored.totalPriceMinor).toBe(booking.totalPriceMinor);
      expect(stored.totalPriceMinor).toBe(50000);
    });

    it.each([0, -1, 1.5, Number.NaN])('rejects %p tickets and leaves seats unchanged', async (tickets) => {
      await expect(service.book('user-1', event.id, tickets)).rejects.toBeInstanceOf(InvalidTicketCountError);
      expect(event.seatsAvailable).toBe(10);
      expect(bookings.bookings).toHaveLength(0);
    });

    it('rejects more tickets than seats available and leaves seats unchanged', async () => {
      await expect(service.book('user-1', event.id, 11)).rejects.toBeInstanceOf(InsufficientSeatsError);
      expect(event.seatsAvailable).toBe(10);
    });

    it('allows booking exactly the remaining seats, then reports sold out', async () => {
      await service.book('user-1', event.id, 10);
      expect(event.seatsAvailable).toBe(0);
      await expect(service.book('user-2', event.id, 1)).rejects.toBeInstanceOf(InsufficientSeatsError);
    });

    it('rejects booking an event that has already started', async () => {
      clock.set(new Date('2026-07-01T18:00:00Z')); // exactly at start counts as started
      await expect(service.book('user-1', event.id, 1)).rejects.toBeInstanceOf(EventAlreadyStartedError);
      expect(event.seatsAvailable).toBe(10);
    });

    it('rejects an unknown event', async () => {
      await expect(service.book('user-1', 'missing', 1)).rejects.toBeInstanceOf(EventNotFoundError);
    });
  });

  describe('cancel', () => {
    it('lets the owner cancel and returns the tickets to the seats available', async () => {
      const booking = await service.book('user-1', event.id, 4);
      const cancelled = await service.cancel('user-1', booking.id);
      expect(cancelled.status).toBe('CANCELLED');
      expect(event.seatsAvailable).toBe(10);
    });

    it('forbids cancelling someone else\'s booking', async () => {
      const booking = await service.book('user-1', event.id, 4);
      await expect(service.cancel('user-2', booking.id)).rejects.toBeInstanceOf(NotBookingOwnerError);
      expect(event.seatsAvailable).toBe(6);
    });

    it('does not allow cancelling twice and does not return seats twice', async () => {
      const booking = await service.book('user-1', event.id, 4);
      await service.cancel('user-1', booking.id);
      await expect(service.cancel('user-1', booking.id)).rejects.toBeInstanceOf(BookingAlreadyCancelledError);
      expect(event.seatsAvailable).toBe(10);
    });

    it('does not allow cancelling once the event has started', async () => {
      const booking = await service.book('user-1', event.id, 4);
      clock.set(new Date('2026-07-01T18:00:01Z'));
      await expect(service.cancel('user-1', booking.id)).rejects.toBeInstanceOf(CancellationWindowClosedError);
      expect(event.seatsAvailable).toBe(6);
    });

    it('fails for an unknown booking', async () => {
      await expect(service.cancel('user-1', 'missing')).rejects.toBeInstanceOf(BookingNotFoundError);
    });
  });

  describe('listMine', () => {
    it('returns only the user\'s bookings and flags which can still be cancelled', async () => {
      const active = await service.book('user-1', event.id, 1);
      const cancelled = await service.book('user-1', event.id, 1);
      await service.cancel('user-1', cancelled.id);
      await service.book('user-2', event.id, 1);

      const mine = await service.listMine('user-1');
      expect(mine).toHaveLength(2);
      expect(mine.find((b) => b.id === active.id)?.cancellable).toBe(true);
      expect(mine.find((b) => b.id === cancelled.id)?.cancellable).toBe(false);
    });

    it('marks bookings as not cancellable once the event started', async () => {
      await service.book('user-1', event.id, 1);
      clock.set(new Date('2026-07-02T00:00:00Z'));
      const [booking] = await service.listMine('user-1');
      expect(booking.cancellable).toBe(false);
    });
  });
});
