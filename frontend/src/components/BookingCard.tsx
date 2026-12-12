import { useState } from 'react';
import type { BookingViewDto } from '../api/types';
import { formatDateTime, formatPrice } from '../lib/format';
import { btnDanger, btnSecondary } from './ui';

interface BookingCardProps {
  booking: BookingViewDto;
  /** Should handle its own errors (e.g. show a toast); the card only tracks progress. */
  onCancel: (bookingId: string) => Promise<void>;
}

export function BookingCard({ booking, onCancel }: BookingCardProps) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const cancelled = booking.status === 'CANCELLED';

  async function confirmCancel() {
    setBusy(true);
    try {
      await onCancel(booking.id);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <article className={`ticket ${cancelled ? 'opacity-75' : ''}`}>
      <div className="ticket-main">
        <p className={`text-sm font-semibold ${cancelled ? 'text-muted' : 'text-ok'}`}>
          {cancelled ? 'Cancelled' : 'Confirmed'}
        </p>
        <h3 className="mt-1 text-xl font-semibold leading-snug">{booking.event.name}</h3>
        <p className="mt-1 text-muted">{booking.event.venue}</p>
        <p className="mt-3 font-medium">{formatDateTime(booking.event.startsAt)}</p>
        <p className="mt-1 text-sm text-muted">
          {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'} at {formatPrice(booking.unitPrice)} · booked {formatDateTime(booking.bookedAt)}
        </p>
      </div>

      <div className="ticket-stub">
        <div>
          <p className="font-display text-2xl font-bold">{formatPrice(booking.totalPrice)}</p>
          <p className="text-sm text-muted">total paid</p>
        </div>

        {booking.cancellable &&
          (confirming ? (
            <div className="flex flex-col gap-2">
              <button type="button" className={btnDanger} disabled={busy} onClick={confirmCancel}>
                {busy ? 'Cancelling…' : 'Yes, cancel'}
              </button>
              <button type="button" className={btnSecondary} disabled={busy} onClick={() => setConfirming(false)}>
                Keep booking
              </button>
            </div>
          ) : (
            <button type="button" className={btnSecondary} onClick={() => setConfirming(true)}>
              Cancel booking
            </button>
          ))}
      </div>
    </article>
  );
}
