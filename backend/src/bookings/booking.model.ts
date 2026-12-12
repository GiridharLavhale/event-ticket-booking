import { Event } from '../events/event.model';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  /** Ticket price at the moment of booking (minor units). */
  unitPriceMinor: number;
  totalPriceMinor: number;
  bookedAt: Date;
  status: BookingStatus;
}

export type NewBooking = Omit<Booking, 'id' | 'status'>;

export interface BookingWithEvent extends Booking {
  event: Event;
}

export interface BookingView extends BookingWithEvent {
  /** True when the booking is confirmed and the event has not started. */
  cancellable: boolean;
}
