/** Abstraction over "now" so time-dependent rules (past events, cancellation) are testable. */
export abstract class Clock {
  abstract now(): Date;
}

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
