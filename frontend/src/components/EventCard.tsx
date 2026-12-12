import type { EventCategory, EventDto } from '../api/types';
import { getBookingBlock } from '../lib/eventStatus';
import { formatDateTime, formatPrice } from '../lib/format';
import { btnPrimary } from './ui';

const CATEGORY_COLOR: Record<EventCategory, string> = {
  concert: '#b4237e',
  conference: '#0e7490',
  sports: '#15803d',
  theatre: '#b42318',
  other: '#475569',
};

const LOW_SEATS_THRESHOLD = 5;

interface EventCardProps {
  event: EventDto;
  onBook: (event: EventDto) => void;
  /** Injectable for tests; defaults to the current time. */
  now?: Date;
}

const BUTTON_LABEL = { started: 'Already started', 'sold-out': 'Sold out' } as const;

export function EventCard({ event, onBook, now }: EventCardProps) {
  const block = getBookingBlock(event, now);
  const lowOnSeats = event.seatsAvailable > 0 && event.seatsAvailable <= LOW_SEATS_THRESHOLD;

  return (
    <article className="ticket">
      <div className="ticket-main">
        <p className="flex items-center gap-2 text-sm text-muted">
          <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLOR[event.category] }} />
          <span className="capitalize">{event.category}</span>
        </p>
        <h3 className="mt-2 text-xl font-semibold leading-snug">{event.name}</h3>
        <p className="mt-1 text-muted">{event.venue}</p>
        <p className="mt-3 font-medium">{formatDateTime(event.startsAt)}</p>
        <p className="mt-1 text-xs text-muted">Event code {event.code}</p>
      </div>

      <div className="ticket-stub">
        <div>
          <p className="font-display text-2xl font-bold">{formatPrice(event.price)}</p>
          <p className="text-sm text-muted">per ticket</p>
        </div>
        <p className={`text-sm font-medium ${lowOnSeats ? 'text-danger' : 'text-muted'}`}>
          {event.seatsAvailable === 0
            ? 'No seats left'
            : lowOnSeats
              ? `Only ${event.seatsAvailable} left`
              : `${event.seatsAvailable} seats left`}
        </p>
        <button type="button" className={btnPrimary} disabled={block !== null} onClick={() => onBook(event)}>
          {block ? BUTTON_LABEL[block] : 'Book tickets'}
        </button>
      </div>
    </article>
  );
}
