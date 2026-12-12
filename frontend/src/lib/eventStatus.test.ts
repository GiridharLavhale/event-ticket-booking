import type { EventDto } from '../api/types';
import { calculateTotal, getBookingBlock, hasStarted, isSoldOut, validateTicketCount } from './eventStatus';

const NOW = new Date('2026-06-01T10:00:00Z');
const makeEvent = (overrides: Partial<EventDto> = {}): EventDto => ({
  id: 'e1',
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: '2026-07-01T18:00:00.000Z',
  price: 250,
  seatsAvailable: 10,
  ...overrides,
});

describe('event status rules', () => {
  it('treats an event whose start time has passed (or is exactly now) as started', () => {
    expect(hasStarted(makeEvent({ startsAt: '2026-06-01T09:59:59Z' }), NOW)).toBe(true);
    expect(hasStarted(makeEvent({ startsAt: '2026-06-01T10:00:00Z' }), NOW)).toBe(true);
    expect(hasStarted(makeEvent(), NOW)).toBe(false);
  });

  it('is sold out when no seats remain', () => {
    expect(isSoldOut(makeEvent({ seatsAvailable: 0 }))).toBe(true);
    expect(isSoldOut(makeEvent({ seatsAvailable: 1 }))).toBe(false);
  });

  it('reports why booking is blocked, with "started" taking priority', () => {
    expect(getBookingBlock(makeEvent(), NOW)).toBeNull();
    expect(getBookingBlock(makeEvent({ seatsAvailable: 0 }), NOW)).toBe('sold-out');
    expect(getBookingBlock(makeEvent({ startsAt: '2026-05-01T10:00:00Z', seatsAvailable: 0 }), NOW)).toBe('started');
  });
});

describe('validateTicketCount', () => {
  it('accepts whole numbers from 1 up to the seats available', () => {
    expect(validateTicketCount(1, 10)).toBeNull();
    expect(validateTicketCount(10, 10)).toBeNull();
  });

  it.each([0, -1, 1.5, Number.NaN])('rejects %p', (value) => {
    expect(validateTicketCount(value, 10)).toMatch(/whole number/i);
  });

  it('rejects more tickets than seats and says how many are left', () => {
    expect(validateTicketCount(11, 10)).toMatch(/only 10/i);
  });
});

describe('calculateTotal', () => {
  it('multiplies without floating point drift', () => {
    expect(calculateTotal(499.99, 3)).toBe(1499.97);
    expect(calculateTotal(0.1, 3)).toBe(0.3);
  });
});
