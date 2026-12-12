import { Booking, BookingWithEvent, NewBooking } from '../../src/bookings/booking.model';
import { BookingRepository } from '../../src/bookings/booking.repository';
import { InMemoryEventRepository } from './in-memory-event.repository';

/** Test double that mimics the atomic seat accounting the Postgres repository performs. */
export class InMemoryBookingRepository extends BookingRepository {
  readonly bookings: Booking[] = [];

  constructor(private readonly events: InMemoryEventRepository) {
    super();
  }

  async reserveAndCreate(data: NewBooking): Promise<Booking | null> {
    const event = await this.events.findById(data.eventId);
    if (!event || event.seatsAvailable < data.tickets) return null;
    event.seatsAvailable -= data.tickets;
    const booking: Booking = { ...data, id: `booking-${this.bookings.length + 1}`, status: 'CONFIRMED' };
    this.bookings.push(booking);
    return booking;
  }

  async findById(id: string) {
    return this.bookings.find((b) => b.id === id) ?? null;
  }

  async cancelAndRelease(id: string): Promise<boolean> {
    const booking = this.bookings.find((b) => b.id === id);
    if (!booking || booking.status === 'CANCELLED') return false;
    booking.status = 'CANCELLED';
    const event = await this.events.findById(booking.eventId);
    if (event) event.seatsAvailable += booking.tickets;
    return true;
  }

  async listByUser(userId: string): Promise<BookingWithEvent[]> {
    const mine = this.bookings.filter((b) => b.userId === userId);
    return Promise.all(mine.map(async (b) => ({ ...b, event: (await this.events.findById(b.eventId))! })));
  }
}
