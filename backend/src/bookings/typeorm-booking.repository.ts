import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BookingEntity } from './booking.entity';
import { Booking, BookingWithEvent, NewBooking } from './booking.model';
import { BookingRepository } from './booking.repository';

@Injectable()
export class TypeOrmBookingRepository extends BookingRepository {
  constructor(private readonly dataSource: DataSource) {
    super();
  }

  async reserveAndCreate(data: NewBooking): Promise<Booking | null> {
    return this.dataSource.transaction(async (manager) => {
      // One conditional UPDATE both checks and takes the seats. Because Postgres locks the row,
      // concurrent requests are serialised and `seats_available` can never go below zero.
      const [rows] = await manager.query(
        `UPDATE events SET seats_available = seats_available - $1
          WHERE id = $2 AND seats_available >= $1
        RETURNING id`,
        [data.tickets, data.eventId],
      );
      if (rows.length === 0) return null;

      return manager.save(manager.create(BookingEntity, { ...data, status: 'CONFIRMED' }));
    });
  }

  findById(id: string): Promise<Booking | null> {
    return this.dataSource.getRepository(BookingEntity).findOneBy({ id });
  }

  async cancelAndRelease(id: string): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      // Only a CONFIRMED booking can flip to CANCELLED, so concurrent cancels release seats once.
      const [rows] = await manager.query(
        `UPDATE bookings SET status = 'CANCELLED'
          WHERE id = $1 AND status = 'CONFIRMED'
        RETURNING event_id, tickets`,
        [id],
      );
      if (rows.length === 0) return false;

      await manager.query(`UPDATE events SET seats_available = seats_available + $1 WHERE id = $2`, [
        rows[0].tickets,
        rows[0].event_id,
      ]);
      return true;
    });
  }

  async listByUser(userId: string): Promise<BookingWithEvent[]> {
    const bookings = await this.dataSource.getRepository(BookingEntity).find({
      where: { userId },
      relations: { event: true },
      order: { bookedAt: 'DESC' },
    });
    return bookings.map((booking) => ({ ...booking, event: booking.event! }));
  }
}
