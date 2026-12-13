import { type FormEvent, useState } from 'react';
import { EVENT_CATEGORIES, type EventCategory, type EventDto, type EventInput } from '../api/types';
import { errorMessage } from '../lib/errors';
import { fromDateTimeLocal, toDateTimeLocal } from '../lib/format';
import { Modal } from './Modal';
import { btnPrimary, btnSecondary, inputClass, labelClass } from './ui';

interface EventFormModalProps {
  /** Present when editing; absent when creating. */
  event?: EventDto;
  onClose: () => void;
  onSubmit: (input: EventInput) => Promise<void>;
}

export function EventFormModal({ event, onClose, onSubmit }: EventFormModalProps) {
  const editing = Boolean(event);
  const [code, setCode] = useState(event?.code ?? '');
  const [name, setName] = useState(event?.name ?? '');
  const [venue, setVenue] = useState(event?.venue ?? '');
  const [category, setCategory] = useState<EventCategory>(event?.category ?? 'concert');
  const [startsAt, setStartsAt] = useState(event ? toDateTimeLocal(event.startsAt) : '');
  const [price, setPrice] = useState(event ? String(event.price) : '');
  const [seats, setSeats] = useState('100');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        code: code.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        startsAt: fromDateTimeLocal(startsAt),
        price: Number(price),
        ...(editing ? {} : { seatsAvailable: Number(seats) }),
      });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit event' : 'Add event'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label htmlFor="ev-code" className={labelClass}>Event code</label>
          <input id="ev-code" required maxLength={30} pattern="[A-Za-z0-9_\-]+" title="Letters, digits, - and _" className={inputClass} value={code} onChange={(e) => setCode(e.target.value)} />
        </div>
        <div>
          <label htmlFor="ev-name" className={labelClass}>Name</label>
          <input id="ev-name" required maxLength={150} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="ev-venue" className={labelClass}>Venue</label>
          <input id="ev-venue" required maxLength={150} className={inputClass} value={venue} onChange={(e) => setVenue(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ev-category" className={labelClass}>Category</label>
            <select id="ev-category" className={`${inputClass} capitalize`} value={category} onChange={(e) => setCategory(e.target.value as EventCategory)}>
              {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ev-price" className={labelClass}>Ticket price (₹)</label>
            <input id="ev-price" type="number" required min={0} step="0.01" className={inputClass} value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ev-start" className={labelClass}>Date and time</label>
            <input id="ev-start" type="datetime-local" required className={inputClass} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          </div>
          {!editing && (
            <div>
              <label htmlFor="ev-seats" className={labelClass}>Seats available</label>
              <input id="ev-seats" type="number" required min={0} step={1} className={inputClass} value={seats} onChange={(e) => setSeats(e.target.value)} />
            </div>
          )}
        </div>
        {editing && <p className="text-xs text-muted">To change seats, use "Add seats" on the events list.</p>}

        {error && <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnSecondary} onClick={onClose}>Close</button>
          <button type="submit" className={btnPrimary} disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add event'}</button>
        </div>
      </form>
    </Modal>
  );
}
