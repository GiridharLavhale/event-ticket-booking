export type Role = 'USER' | 'ADMIN';
export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | 'other';
export const EVENT_CATEGORIES: EventCategory[] = ['concert', 'conference', 'sports', 'theatre', 'other'];

export interface AuthUser { id: string; name: string; email: string; role: Role }
export interface AuthResult { accessToken: string; user: AuthUser }

export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  /** Price per ticket in rupees. */
  price: number;
  seatsAvailable: number;
}

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
}

export interface BookingViewDto extends BookingDto {
  event: EventDto;
  /** Computed by the server: confirmed and the event has not started. */
  cancellable: boolean;
}

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable?: number;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
}
