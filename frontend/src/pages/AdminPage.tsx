import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { EventDto, EventInput } from '../api/types';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { EventFormModal } from '../components/EventFormModal';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { btnDanger, btnPrimary, btnSecondary } from '../components/ui';
import { errorMessage } from '../lib/errors';
import { formatDateTime, formatPrice } from '../lib/format';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventDto }
  | { kind: 'seats'; event: EventDto }
  | { kind: 'delete'; event: EventDto };

export function AdminPage() {
  const notify = useToast();
  const [events, setEvents] = useState<EventDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setEvents(await api.listEvents());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const close = () => setDialog(null);

  async function save(input: EventInput) {
    if (dialog?.kind === 'edit') {
      await api.updateEvent(dialog.event.id, input);
      notify(`Saved changes to ${input.name}.`);
    } else {
      await api.createEvent(input);
      notify(`Added ${input.name}.`);
    }
    close();
    await load();
  }

  async function addSeats(seats: number) {
    if (dialog?.kind !== 'seats') return;
    await api.addSeats(dialog.event.id, seats);
    notify(`Added ${seats} seat${seats === 1 ? '' : 's'} to ${dialog.event.name}.`);
    close();
    await load();
  }

  async function remove() {
    if (dialog?.kind !== 'delete') return;
    setDeleting(true);
    try {
      await api.deleteEvent(dialog.event.id);
      notify(`Deleted ${dialog.event.name}.`);
      close();
      await load();
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold md:text-5xl">Manage events</h1>
          <p className="mt-2 text-muted">Upcoming events you can edit, restock or remove.</p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => setDialog({ kind: 'create' })}>Add event</button>
      </div>

      <section aria-live="polite" className="mt-6">
        {error && <p role="alert" className="rounded-lg bg-danger/10 p-4 text-danger">{error}</p>}
        {!error && events === null && <p className="text-muted">Loading events…</p>}
        {events?.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line p-8 text-center text-muted">No upcoming events. Add the first one.</p>
        )}
        {events && events.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-line bg-ticket">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="p-3 font-semibold">Event</th>
                  <th className="p-3 font-semibold">Date</th>
                  <th className="p-3 font-semibold">Price</th>
                  <th className="p-3 font-semibold">Seats left</th>
                  <th className="p-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id} className="border-b border-line last:border-0">
                    <td className="p-3">
                      <p className="font-semibold">{event.name}</p>
                      <p className="text-muted">{event.venue} · {event.code}</p>
                    </td>
                    <td className="p-3">{formatDateTime(event.startsAt)}</td>
                    <td className="p-3">{formatPrice(event.price)}</td>
                    <td className="p-3">{event.seatsAvailable}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button type="button" className={btnSecondary} onClick={() => setDialog({ kind: 'edit', event })}>Edit</button>
                        <button type="button" className={btnSecondary} onClick={() => setDialog({ kind: 'seats', event })}>Add seats</button>
                        <button type="button" className={btnDanger} onClick={() => setDialog({ kind: 'delete', event })}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && (
        <EventFormModal event={dialog.kind === 'edit' ? dialog.event : undefined} onClose={close} onSubmit={save} />
      )}
      {dialog?.kind === 'seats' && <AddSeatsModal event={dialog.event} onClose={close} onSubmit={addSeats} />}
      {dialog?.kind === 'delete' && (
        <Modal title="Delete this event?" onClose={close}>
          <p className="text-muted">
            "{dialog.event.name}" will be removed for everyone. Events that still have confirmed bookings cannot be deleted.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className={btnSecondary} onClick={close}>Keep event</button>
            <button type="button" className={btnDanger} disabled={deleting} onClick={remove}>{deleting ? 'Deleting…' : 'Delete event'}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
