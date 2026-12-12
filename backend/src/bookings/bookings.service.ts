import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock';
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
import { calculateTotalMinor } from '../common/money';
import { Event } from '../events/event.model';
import { EventRepository } from '../events/event.repository';
import { Booking, BookingView } from './booking.model';
import { BookingRepository } from './booking.repository';

@Injectable()
export class BookingsService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    if (!Number.isInteger(tickets) || tickets < 1) throw new InvalidTicketCountError();

    const event = await this.events.findById(eventId);
    if (!event) throw new EventNotFoundError();

    const now = this.clock.now();
    this.assertBookable(event, tickets, now);

    // The repository re-checks seats atomically, so two concurrent bookings can never oversell.
    const booking = await this.bookings.reserveAndCreate({
      userId,
      eventId,
      tickets,
      unitPriceMinor: event.priceMinor,
      totalPriceMinor: calculateTotalMinor(event.priceMinor, tickets),
      bookedAt: now,
    });
    if (!booking) throw new InsufficientSeatsError(0);
    return booking;
  }

  /** A booking is possible only before the event starts and while enough seats remain. */
  private assertBookable(event: Event, tickets: number, now: Date): void {
    if (event.startsAt <= now) throw new EventAlreadyStartedError();
    if (tickets > event.seatsAvailable) throw new InsufficientSeatsError(event.seatsAvailable);
  }

  async cancel(userId: string, bookingId: string): Promise<Booking> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new BookingNotFoundError();
    if (booking.userId !== userId) throw new NotBookingOwnerError();
    if (booking.status === 'CANCELLED') throw new BookingAlreadyCancelledError();

    const event = await this.events.findById(booking.eventId);
    if (event && event.startsAt <= this.clock.now()) throw new CancellationWindowClosedError();

    if (!(await this.bookings.cancelAndRelease(bookingId))) throw new BookingAlreadyCancelledError();
    return { ...booking, status: 'CANCELLED' };
  }

  async listMine(userId: string): Promise<BookingView[]> {
    const now = this.clock.now();
    const bookings = await this.bookings.listByUser(userId);
    return bookings.map((b) => ({
      ...b,
      cancellable: b.status === 'CONFIRMED' && b.event.startsAt > now,
    }));
  }
}
