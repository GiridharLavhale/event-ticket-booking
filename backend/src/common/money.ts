/**
 * Money is stored and calculated as integer minor units (e.g. paise/cents)
 * so totals never suffer floating point rounding errors.
 */

/** Converts a major-unit amount (e.g. 499.99) to integer minor units (49999). */
export const toMinor = (major: number): number => Math.round(major * 100);

/** Converts integer minor units back to a major-unit amount for API output. */
export const fromMinor = (minor: number): number => minor / 100;

/** Total price in minor units for `tickets` tickets at `unitPriceMinor` each. */
export const calculateTotalMinor = (unitPriceMinor: number, tickets: number): number =>
  unitPriceMinor * tickets;
