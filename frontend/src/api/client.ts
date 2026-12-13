import type {
  AuthResult, BookingDto, BookingViewDto, EventDto, EventInput, EventSearchParams,
} from './types';

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

let authToken: string | null = null;
let onUnauthorized: () => void = () => {};

export const setAuthToken = (token: string | null) => { authToken = token; };
/** Called when a request made with a token comes back 401 (expired or revoked session). */
export const setUnauthorizedHandler = (handler: () => void) => { onUnauthorized = handler; };

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(authToken && { Authorization: `Bearer ${authToken}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && authToken) onUnauthorized();
    const message = Array.isArray(data.message) ? data.message.join('. ') : data.message;
    throw new ApiError(message ?? response.statusText ?? 'Request failed', response.status);
  }
  return data as T;
}

const toQuery = (params: EventSearchParams): string => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => value && query.set(key, value));
  return query.toString();
};

export const api = {
  register: (input: { name: string; email: string; password: string }) =>
    request<AuthResult>('POST', '/auth/register', input),
  login: (input: { email: string; password: string }) => request<AuthResult>('POST', '/auth/login', input),

  listEvents: () => request<EventDto[]>('GET', '/events'),
  searchEvents: (params: EventSearchParams) => request<EventDto[]>('GET', `/events/search?${toQuery(params)}`),
  createEvent: (input: EventInput) => request<EventDto>('POST', '/events', input),
  updateEvent: (id: string, input: Partial<EventInput>) => request<EventDto>('PUT', `/events/${id}`, input),
  deleteEvent: (id: string) => request<void>('DELETE', `/events/${id}`),
  addSeats: (id: string, seats: number) => request<EventDto>('POST', `/events/${id}/add-seats`, { seats }),

  book: (eventId: string, tickets: number) => request<BookingDto>('POST', `/events/${eventId}/book`, { tickets }),
  myBookings: () => request<BookingViewDto[]>('GET', '/bookings/me'),
  cancelBooking: (id: string) => request<BookingDto>('POST', `/bookings/${id}/cancel`),
};
