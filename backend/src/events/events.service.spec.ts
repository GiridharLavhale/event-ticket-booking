import { FixedClock } from '../../test/fakes/fixed-clock';
import { InMemoryEventRepository } from '../../test/fakes/in-memory-event.repository';
import {
  DuplicateEventCodeError,
  EventHasBookingsError,
  EventNotFoundError,
  ValidationError,
} from '../common/errors';
import { CreateEventInput, EventsService } from './events.service';

const FUTURE = new Date('2026-07-01T18:00:00Z');
const baseInput: CreateEventInput = {
  code: 'rock-2026',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: FUTURE,
  price: 499.99,
  seatsAvailable: 100,
};

describe('EventsService', () => {
  let repo: InMemoryEventRepository;
  let clock: FixedClock;
  let service: EventsService;

  beforeEach(() => {
    repo = new InMemoryEventRepository();
    clock = new FixedClock();
    service = new EventsService(repo, clock);
  });

  describe('create', () => {
    it('stores the code normalised and the price in minor units', async () => {
      const event = await service.create(baseInput);
      expect(event).toMatchObject({ code: 'ROCK-2026', priceMinor: 49999, seatsAvailable: 100 });
    });

    it('rejects a duplicate event code (case-insensitive)', async () => {
      await service.create(baseInput);
      await expect(service.create({ ...baseInput, code: 'Rock-2026', name: 'Other' })).rejects.toBeInstanceOf(
        DuplicateEventCodeError,
      );
    });
  });

  describe('listUpcoming', () => {
    it('returns only events that have not started yet', async () => {
      await service.create(baseInput);
      await service.create({ ...baseInput, code: 'OLD-1', startsAt: new Date('2026-05-01T10:00:00Z') });
      const upcoming = await service.listUpcoming();
      expect(upcoming.map((e) => e.code)).toEqual(['ROCK-2026']);
    });
  });

  describe('search', () => {
    it('converts the price range to minor units and passes the current time', async () => {
      await service.search({ name: 'rock', minPrice: 10, maxPrice: 20.5 });
      expect(repo.lastSearch?.filter).toMatchObject({ name: 'rock', minPriceMinor: 1000, maxPriceMinor: 2050 });
      expect(repo.lastSearch?.now).toEqual(clock.now());
    });

    it('rejects an inverted price range', async () => {
      await expect(service.search({ minPrice: 50, maxPrice: 10 })).rejects.toBeInstanceOf(ValidationError);
    });

    it('rejects an inverted date range', async () => {
      await expect(
        service.search({ dateFrom: new Date('2026-08-01'), dateTo: new Date('2026-07-01') }),
      ).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe('update', () => {
    it('fails for an unknown event', async () => {
      await expect(service.update('missing', { name: 'x' })).rejects.toBeInstanceOf(EventNotFoundError);
    });

    it('rejects a code that belongs to a different event', async () => {
      await service.create(baseInput);
      const second = await service.create({ ...baseInput, code: 'JAZZ-1', name: 'Jazz' });
      await expect(service.update(second.id, { code: 'rock-2026' })).rejects.toBeInstanceOf(
        DuplicateEventCodeError,
      );
    });

    it('allows an event to keep its own code and updates other fields', async () => {
      const event = await service.create(baseInput);
      const updated = await service.update(event.id, { code: 'ROCK-2026', price: 600, venue: 'Dome' });
      expect(updated).toMatchObject({ code: 'ROCK-2026', priceMinor: 60000, venue: 'Dome' });
    });
  });

  describe('remove', () => {
    it('fails for an unknown event', async () => {
      await expect(service.remove('missing')).rejects.toBeInstanceOf(EventNotFoundError);
    });

    it('refuses to delete an event that has confirmed bookings', async () => {
      const event = await service.create(baseInput);
      repo.eventIdsWithConfirmedBookings.add(event.id);
      await expect(service.remove(event.id)).rejects.toBeInstanceOf(EventHasBookingsError);
    });

    it('deletes an event without confirmed bookings', async () => {
      const event = await service.create(baseInput);
      await service.remove(event.id);
      expect(repo.events).toHaveLength(0);
    });
  });

  describe('addSeats', () => {
    it('increases the seats available', async () => {
      const event = await service.create(baseInput);
      const updated = await service.addSeats(event.id, 50);
      expect(updated.seatsAvailable).toBe(150);
    });

    it.each([0, -5, 2.5])('rejects %p seats', async (seats) => {
      const event = await service.create(baseInput);
      await expect(service.addSeats(event.id, seats)).rejects.toBeInstanceOf(ValidationError);
    });

    it('fails for an unknown event', async () => {
      await expect(service.addSeats('missing', 10)).rejects.toBeInstanceOf(EventNotFoundError);
    });
  });
});
