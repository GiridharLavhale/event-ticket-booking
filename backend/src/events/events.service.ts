import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock';
import {
  DuplicateEventCodeError,
  EventHasBookingsError,
  EventNotFoundError,
  ValidationError,
} from '../common/errors';
import { toMinor } from '../common/money';
import { Event, EventCategory, EventPatch } from './event.model';
import { EventRepository } from './event.repository';

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  /** Major units, e.g. 499.99 */
  price: number;
  seatsAvailable: number;
}
export type UpdateEventInput = Partial<Omit<CreateEventInput, 'seatsAvailable'>>;

export interface SearchEventsInput {
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  /** Major units */
  minPrice?: number;
  maxPrice?: number;
}

@Injectable()
export class EventsService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async create(input: CreateEventInput): Promise<Event> {
    const code = this.normaliseCode(input.code);
    if (await this.events.findByCode(code)) throw new DuplicateEventCodeError(code);

    return this.events.create({
      code,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category,
      startsAt: input.startsAt,
      priceMinor: toMinor(input.price),
      seatsAvailable: input.seatsAvailable,
    });
  }

  listUpcoming(): Promise<Event[]> {
    return this.events.listUpcoming(this.clock.now());
  }

  async search(input: SearchEventsInput): Promise<Event[]> {
    const { minPrice, maxPrice, ...rest } = input;
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new ValidationError('minPrice must not be greater than maxPrice');
    }
    if (input.dateFrom && input.dateTo && input.dateFrom > input.dateTo) {
      throw new ValidationError('dateFrom must not be after dateTo');
    }
    return this.events.search(
      {
        ...rest,
        minPriceMinor: minPrice === undefined ? undefined : toMinor(minPrice),
        maxPriceMinor: maxPrice === undefined ? undefined : toMinor(maxPrice),
      },
      this.clock.now(),
    );
  }

  async getById(id: string): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) throw new EventNotFoundError();
    return event;
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.getById(id);

    const patch: EventPatch = {};
    if (input.code !== undefined) {
      const code = this.normaliseCode(input.code);
      const owner = await this.events.findByCode(code);
      if (owner && owner.id !== existing.id) throw new DuplicateEventCodeError(code);
      patch.code = code;
    }
    if (input.name !== undefined) patch.name = input.name.trim();
    if (input.venue !== undefined) patch.venue = input.venue.trim();
    if (input.category !== undefined) patch.category = input.category;
    if (input.startsAt !== undefined) patch.startsAt = input.startsAt;
    if (input.price !== undefined) patch.priceMinor = toMinor(input.price);

    return this.events.update(id, patch);
  }

  async remove(id: string): Promise<void> {
    await this.getById(id);
    if (await this.events.hasConfirmedBookings(id)) throw new EventHasBookingsError();
    await this.events.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError('seats must be a whole number of at least 1');
    }
    const updated = await this.events.addSeats(id, seats);
    if (!updated) throw new EventNotFoundError();
    return updated;
  }

  private normaliseCode(code: string): string {
    return code.trim().toUpperCase();
  }
}
