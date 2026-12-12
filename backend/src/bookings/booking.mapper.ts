import { fromMinor } from '../common/money';
import { EventResponse, toEventResponse } from '../events/event.mapper';
import { Booking, BookingView } from './booking.model';

export interface BookingResponse {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  status: string;
}

export interface BookingViewResponse extends BookingResponse {
  event: EventResponse;
  cancellable: boolean;
}

export const toBookingResponse = (booking: Booking): BookingResponse => ({
  id: booking.id,
  userId: booking.userId,
  eventId: booking.eventId,
  tickets: booking.tickets,
  unitPrice: fromMinor(booking.unitPriceMinor),
  totalPrice: fromMinor(booking.totalPriceMinor),
  bookedAt: booking.bookedAt.toISOString(),
  status: booking.status,
});

export const toBookingViewResponse = (view: BookingView): BookingViewResponse => ({
  ...toBookingResponse(view),
  event: toEventResponse(view.event),
  cancellable: view.cancellable,
});
