import { Clock } from '../../src/common/clock';

/** A clock tests can set and advance, so time-based rules are deterministic. */
export class FixedClock extends Clock {
  constructor(private current: Date = new Date('2026-06-01T10:00:00Z')) {
    super();
  }
  now(): Date {
    return new Date(this.current);
  }
  set(date: Date): void {
    this.current = date;
  }
}
