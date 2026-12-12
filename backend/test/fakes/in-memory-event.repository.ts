import { EventRepository } from '../../src/events/event.repository';
import { Event, EventPatch, EventSearchFilter, NewEvent } from '../../src/events/event.model';

/** Test double for event persistence. Search filtering itself is covered by e2e tests against Postgres. */
export class InMemoryEventRepository extends EventRepository {
  readonly events: Event[] = [];
  readonly eventIdsWithConfirmedBookings = new Set<string>();
  lastSearch?: { filter: EventSearchFilter; now: Date };

  async findById(id: string) {
    return this.events.find((e) => e.id === id) ?? null;
  }
  async findByCode(code: string) {
    return this.events.find((e) => e.code === code) ?? null;
  }
  async create(data: NewEvent) {
    const event: Event = { ...data, id: `event-${this.events.length + 1}`, createdAt: new Date() };
    this.events.push(event);
    return event;
  }
  async update(id: string, patch: EventPatch) {
    const event = this.events.find((e) => e.id === id)!;
    Object.assign(event, patch);
    return event;
  }
  async delete(id: string) {
    const index = this.events.findIndex((e) => e.id === id);
    if (index >= 0) this.events.splice(index, 1);
  }
  async listUpcoming(now: Date) {
    return this.events.filter((e) => e.startsAt > now).sort((a, b) => +a.startsAt - +b.startsAt);
  }
  async search(filter: EventSearchFilter, now: Date) {
    this.lastSearch = { filter, now };
    return this.listUpcoming(now);
  }
  async addSeats(id: string, seats: number) {
    const event = this.events.find((e) => e.id === id);
    if (!event) return null;
    event.seatsAvailable += seats;
    return event;
  }
  async hasConfirmedBookings(id: string) {
    return this.eventIdsWithConfirmedBookings.has(id);
  }
}
