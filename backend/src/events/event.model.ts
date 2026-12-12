export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  /** Ticket price in integer minor units (e.g. paise). */
  priceMinor: number;
  seatsAvailable: number;
  createdAt: Date;
}

export type NewEvent = Omit<Event, 'id' | 'createdAt'>;
export type EventPatch = Partial<Omit<NewEvent, 'seatsAvailable'>>;

/** Filters applied by the repository; prices are already in minor units. */
export interface EventSearchFilter {
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  minPriceMinor?: number;
  maxPriceMinor?: number;
}
