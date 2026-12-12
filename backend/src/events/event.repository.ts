import { Event, EventPatch, EventSearchFilter, NewEvent } from './event.model';

/** Persistence port for events. */
export abstract class EventRepository {
  abstract findById(id: string): Promise<Event | null>;
  abstract findByCode(code: string): Promise<Event | null>;
  abstract create(data: NewEvent): Promise<Event>;
  abstract update(id: string, patch: EventPatch): Promise<Event>;
  abstract delete(id: string): Promise<void>;
  /** Events whose start is after `now`, soonest first. */
  abstract listUpcoming(now: Date): Promise<Event[]>;
  /** Upcoming events matching every provided filter. */
  abstract search(filter: EventSearchFilter, now: Date): Promise<Event[]>;
  /** Atomically adds seats; resolves null when the event does not exist. */
  abstract addSeats(id: string, seats: number): Promise<Event | null>;
  abstract hasConfirmedBookings(id: string): Promise<boolean>;
}
