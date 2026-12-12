import { Booking, BookingWithEvent, NewBooking } from './booking.model';

/** Persistence port for bookings. Seat accounting is part of these atomic operations. */
export abstract class BookingRepository {
  /**
   * Atomically takes `tickets` seats from the event and stores a CONFIRMED booking.
   * Resolves null (and changes nothing) when fewer seats are available.
   */
  abstract reserveAndCreate(data: NewBooking): Promise<Booking | null>;
  abstract findById(id: string): Promise<Booking | null>;
  /**
   * Atomically marks a CONFIRMED booking CANCELLED and returns its seats.
   * Resolves false (and changes nothing) if it was not CONFIRMED.
   */
  abstract cancelAndRelease(id: string): Promise<boolean>;
  abstract listByUser(userId: string): Promise<BookingWithEvent[]>;
}
