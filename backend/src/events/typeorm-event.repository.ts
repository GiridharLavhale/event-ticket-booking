import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BookingEntity } from '../bookings/booking.entity';
import { isUniqueViolation } from '../common/db-errors';
import { DuplicateEventCodeError } from '../common/errors';
import { EventEntity } from './event.entity';
import { Event, EventPatch, EventSearchFilter, NewEvent } from './event.model';
import { EventRepository } from './event.repository';

/** Escapes LIKE wildcards so user input is matched literally. */
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class TypeOrmEventRepository extends EventRepository {
  constructor(@InjectRepository(EventEntity) private readonly repo: Repository<EventEntity>) {
    super();
  }

  findById(id: string): Promise<Event | null> {
    return this.repo.findOneBy({ id });
  }

  findByCode(code: string): Promise<Event | null> {
    return this.repo.findOneBy({ code });
  }

  async create(data: NewEvent): Promise<Event> {
    try {
      return await this.repo.save(this.repo.create(data));
    } catch (error) {
      if (isUniqueViolation(error)) throw new DuplicateEventCodeError(data.code);
      throw error;
    }
  }

  async update(id: string, patch: EventPatch): Promise<Event> {
    if (Object.keys(patch).length > 0) {
      try {
        await this.repo.update(id, patch);
      } catch (error) {
        if (isUniqueViolation(error)) throw new DuplicateEventCodeError(patch.code ?? '');
        throw error;
      }
    }
    return this.repo.findOneByOrFail({ id });
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  listUpcoming(now: Date): Promise<Event[]> {
    return this.search({}, now);
  }

  search(filter: EventSearchFilter, now: Date): Promise<Event[]> {
    const query = this.repo.createQueryBuilder('e').where('e.startsAt > :now', { now });

    if (filter.name) query.andWhere('e.name ILIKE :name', { name: `%${escapeLike(filter.name)}%` });
    if (filter.venue) query.andWhere('e.venue ILIKE :venue', { venue: `%${escapeLike(filter.venue)}%` });
    if (filter.category) query.andWhere('e.category = :category', { category: filter.category });
    if (filter.dateFrom) query.andWhere('e.startsAt >= :dateFrom', { dateFrom: filter.dateFrom });
    if (filter.dateTo) query.andWhere('e.startsAt <= :dateTo', { dateTo: filter.dateTo });
    if (filter.minPriceMinor !== undefined) query.andWhere('e.priceMinor >= :min', { min: filter.minPriceMinor });
    if (filter.maxPriceMinor !== undefined) query.andWhere('e.priceMinor <= :max', { max: filter.maxPriceMinor });

    return query.orderBy('e.startsAt', 'ASC').addOrderBy('e.code', 'ASC').getMany();
  }

  async addSeats(id: string, seats: number): Promise<Event | null> {
    // Single atomic "seats = seats + n" statement: safe under concurrent bookings.
    const result = await this.repo.increment({ id }, 'seatsAvailable', seats);
    return result.affected ? this.repo.findOneBy({ id }) : null;
  }

  async hasConfirmedBookings(id: string): Promise<boolean> {
    return this.repo.manager.exists(BookingEntity, { where: { eventId: id, status: 'CONFIRMED' } });
  }
}
