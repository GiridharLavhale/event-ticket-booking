import { formatDateTime, formatPrice, fromDateTimeLocal, toDateTimeLocal } from './format';

describe('formatting helpers', () => {
  it('formats prices as Indian rupees', () => {
    expect(formatPrice(1499.97)).toBe('₹1,499.97');
    expect(formatPrice(0)).toBe('₹0.00');
  });

  it('formats an ISO date-time for people', () => {
    expect(formatDateTime('2026-07-01T18:00:00.000Z')).toMatch(/2026/);
  });

  it('round-trips between ISO and <input type="datetime-local"> values', () => {
    const iso = '2026-07-01T18:30:00.000Z';
    const local = toDateTimeLocal(iso);
    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(fromDateTimeLocal(local)).toBe(iso);
  });
});
