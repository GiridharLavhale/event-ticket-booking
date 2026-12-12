import { calculateTotalMinor, fromMinor, toMinor } from './money';

describe('money helpers', () => {
  it('converts major units to integer minor units without float drift', () => {
    expect(toMinor(499.99)).toBe(49999);
    expect(toMinor(0.1 + 0.2)).toBe(30);
    expect(toMinor(0)).toBe(0);
  });

  it('converts minor units back to major units', () => {
    expect(fromMinor(49999)).toBe(499.99);
    expect(fromMinor(0)).toBe(0);
  });

  it('multiplies unit price by ticket count in minor units', () => {
    expect(calculateTotalMinor(49999, 3)).toBe(149997);
  });
});
