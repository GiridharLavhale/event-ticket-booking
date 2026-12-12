import type { BookingViewDto, EventDto } from '../api/types';

export const makeEvent = (overrides: Partial<EventDto> = {}): EventDto => ({
  id: 'event-1',
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: '2026-07-01T18:00:00.000Z',
  price: 250,
  seatsAvailable: 10,
  ...overrides,
});

export const makeBooking = (overrides: Partial<BookingViewDto> = {}): BookingViewDto => ({
  id: 'booking-1',
  userId: 'user-1',
  eventId: 'event-1',
  tickets: 2,
  unitPrice: 250,
  totalPrice: 500,
  bookedAt: '2026-06-01T10:00:00.000Z',
  status: 'CONFIRMED',
  cancellable: true,
  event: makeEvent(),
  ...overrides,
});
