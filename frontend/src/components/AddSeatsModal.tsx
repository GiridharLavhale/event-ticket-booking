import { type FormEvent, useState } from 'react';
import type { EventDto } from '../api/types';
import { errorMessage } from '../lib/errors';
import { Modal } from './Modal';
import { btnPrimary, btnSecondary, inputClass, labelClass } from './ui';

interface AddSeatsModalProps {
  event: EventDto;
  onClose: () => void;
  onSubmit: (seats: number) => Promise<void>;
}

export function AddSeatsModal({ event, onClose, onSubmit }: AddSeatsModalProps) {
  const [value, setValue] = useState('10');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const seats = Number(value);
  const invalid = !Number.isInteger(seats) || seats < 1;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (invalid) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(seats);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="text-muted">{event.seatsAvailable} seats are available right now.</p>
        <label htmlFor="add-seats" className={`${labelClass} mt-4`}>Seats to add</label>
        <input id="add-seats" type="number" min={1} step={1} required autoFocus className={inputClass} value={value} onChange={(e) => setValue(e.target.value)} />
        {value !== '' && invalid && <p className="mt-2 text-sm text-danger">Enter a whole number of at least 1.</p>}
        {error && <p role="alert" className="mt-3 rounded-lg bg-danger/10 p-3 text-sm text-danger">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={onClose}>Close</button>
          <button type="submit" className={btnPrimary} disabled={invalid || busy}>{busy ? 'Adding…' : 'Add seats'}</button>
        </div>
      </form>
    </Modal>
  );
}
