import { type FormEvent, useState } from 'react';
import type { EventDto } from '../api/types';
import { calculateTotal, validateTicketCount } from '../lib/eventStatus';
import { errorMessage } from '../lib/errors';
import { formatPrice } from '../lib/format';
import { Modal } from './Modal';
import { btnPrimary, btnSecondary, inputClass, labelClass } from './ui';

interface BookModalProps {
  event: EventDto;
  onClose: () => void;
  /** Resolves when the booking succeeded; rejects with a readable message otherwise. */
  onConfirm: (tickets: number) => Promise<void>;
}

export function BookModal({ event, onClose, onConfirm }: BookModalProps) {
  const [value, setValue] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const tickets = value.trim() === '' ? Number.NaN : Number(value);
  const validationError = validateTicketCount(tickets, event.seatsAvailable);
  const current = Number.isInteger(tickets) ? tickets : 0;

  const step = (delta: number) =>
    setValue(String(Math.min(event.seatsAvailable, Math.max(1, current + delta))));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (validationError) return;
    setSubmitting(true);
    setServerError(null);
    try {
      await onConfirm(tickets);
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="text-muted">{formatPrice(event.price)} per ticket · {event.seatsAvailable} seats left</p>

        <label htmlFor="tickets" className={`${labelClass} mt-5`}>Number of tickets</label>
        <div className="flex items-center gap-2">
          <button type="button" className={btnSecondary} aria-label="Decrease tickets" disabled={current <= 1} onClick={() => step(-1)}>−</button>
          <input
            id="tickets"
            type="number"
            inputMode="numeric"
            className={`${inputClass} text-center`}
            value={value}
            autoFocus
            aria-invalid={validationError ? true : undefined}
            onChange={(e) => setValue(e.target.value)}
          />
          <button type="button" className={btnSecondary} aria-label="Increase tickets" disabled={current >= event.seatsAvailable} onClick={() => step(1)}>+</button>
        </div>
        <p className="mt-2 min-h-5 text-sm text-danger" aria-live="polite">{validationError}</p>

        <p className="mt-3 flex items-baseline justify-between border-t border-dashed border-line pt-4">
          <span className="text-muted">Total</span>
          <span data-testid="total" className="font-display text-2xl font-bold">
            {validationError ? '—' : formatPrice(calculateTotal(event.price, tickets))}
          </span>
        </p>

        {serverError && <p role="alert" className="mt-3 rounded-lg bg-danger/10 p-3 text-sm text-danger">{serverError}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={onClose}>Close</button>
          <button type="submit" className={btnPrimary} disabled={Boolean(validationError) || submitting}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
