import { fromMinor } from '../common/money';
import { Event } from './event.model';

/** Shape of an event in API responses (prices in major units, dates as ISO strings). */
export interface EventResponse {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export const toEventResponse = (event: Event): EventResponse => ({
  id: event.id,
  code: event.code,
  name: event.name,
  venue: event.venue,
  category: event.category,
  startsAt: event.startsAt.toISOString(),
  price: fromMinor(event.priceMinor),
  seatsAvailable: event.seatsAvailable,
});
