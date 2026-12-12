/**
 * Domain errors. They carry a transport-agnostic `kind`; the HTTP layer
 * (DomainExceptionFilter) is the only place that maps kinds to status codes.
 */
export type ErrorKind = 'validation' | 'unauthorized' | 'forbidden' | 'not_found' | 'conflict';

export abstract class DomainError extends Error {
  abstract readonly kind: ErrorKind;
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends DomainError { readonly kind = 'validation' as const; }
export class UnauthorizedError extends DomainError { readonly kind = 'unauthorized' as const; }
export class ForbiddenError extends DomainError { readonly kind = 'forbidden' as const; }
export class NotFoundError extends DomainError { readonly kind = 'not_found' as const; }
export class ConflictError extends DomainError { readonly kind = 'conflict' as const; }

// ---- Auth -------------------------------------------------------------
export class DuplicateEmailError extends ConflictError {
  constructor() { super('An account with this email already exists'); }
}
export class InvalidCredentialsError extends UnauthorizedError {
  constructor() { super('Invalid email or password'); }
}

// ---- Events -----------------------------------------------------------
export class EventNotFoundError extends NotFoundError {
  constructor() { super('Event not found'); }
}
export class DuplicateEventCodeError extends ConflictError {
  constructor(code: string) { super(`An event with code "${code}" already exists`); }
}
export class EventHasBookingsError extends ConflictError {
  constructor() { super('Event has confirmed bookings and cannot be deleted'); }
}
