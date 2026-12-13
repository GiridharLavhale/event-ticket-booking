import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { BookingViewDto } from '../api/types';
import { BookingCard } from '../components/BookingCard';
import { useToast } from '../components/Toast';
import { errorMessage } from '../lib/errors';

export function MyBookingsPage() {
  const notify = useToast();
  const [bookings, setBookings] = useState<BookingViewDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function cancel(bookingId: string) {
    try {
      await api.cancelBooking(bookingId);
      notify('Booking cancelled. Your tickets were released.');
    } catch (err) {
      notify(errorMessage(err), 'error');
    }
    await load(); // refresh either way so the list matches the server
  }

  return (
    <>
      <h1 className="text-4xl font-bold md:text-5xl">My bookings</h1>
      <section aria-live="polite" className="mt-6">
        {error && <p role="alert" className="rounded-lg bg-danger/10 p-4 text-danger">{error}</p>}
        {!error && bookings === null && <p className="text-muted">Loading your bookings…</p>}
        {bookings?.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line p-8 text-center text-muted">
            You haven't booked anything yet. <Link to="/" className="font-semibold text-action underline">Browse events</Link>
          </p>
        )}
        <div className="grid gap-5 xl:grid-cols-2">
          {bookings?.map((b) => <BookingCard key={b.id} booking={b} onCancel={cancel} />)}
        </div>
      </section>
    </>
  );
}
