import type { EventDto } from '../api/types';

export type BookingBlock = 'started' | 'sold-out' | null;

export const hasStarted = (event: EventDto, now: Date = new Date()): boolean =>
  new Date(event.startsAt).getTime() <= now.getTime();

export const isSoldOut = (event: EventDto): boolean => event.seatsAvailable <= 0;

/** Why an event cannot be booked right now, or null when it can. "Started" wins over "sold out". */
export function getBookingBlock(event: EventDto, now: Date = new Date()): BookingBlock {
  if (hasStarted(event, now)) return 'started';
  if (isSoldOut(event)) return 'sold-out';
  return null;
}

/** Mirrors the server rule: a whole number of at least 1 that does not exceed the seats left. */
export function validateTicketCount(tickets: number, seatsAvailable: number): string | null {
  if (!Number.isInteger(tickets) || tickets < 1) return 'Enter a whole number of at least 1.';
  if (tickets > seatsAvailable) return `Only ${seatsAvailable} seat${seatsAvailable === 1 ? '' : 's'} left.`;
  return null;
}

/** Total price in rupees, computed in paise to avoid floating point drift. */
export const calculateTotal = (unitPrice: number, tickets: number): number =>
  (Math.round(unitPrice * 100) * tickets) / 100;
