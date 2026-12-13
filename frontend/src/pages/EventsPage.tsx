import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { EVENT_CATEGORIES, type EventDto, type EventSearchParams } from '../api/types';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { useToast } from '../components/Toast';
import { btnSecondary, inputClass, labelClass } from '../components/ui';
import { errorMessage } from '../lib/errors';
import { useDebounced } from '../lib/useDebounced';

const hasFilters = (filters: EventSearchParams) => Object.values(filters).some(Boolean);

export function EventsPage() {
  const notify = useToast();
  const [filters, setFilters] = useState<EventSearchParams>({});
  const [showMore, setShowMore] = useState(false);
  const [events, setEvents] = useState<EventDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<EventDto | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const debounced = useDebounced(filters);

  useEffect(() => {
    let ignore = false;
    const request = hasFilters(debounced) ? api.searchEvents(debounced) : api.listEvents();
    request
      .then((data) => { if (!ignore) { setEvents(data); setError(null); } })
      .catch((err) => { if (!ignore) setError(errorMessage(err)); });
    return () => { ignore = true; };
  }, [debounced, reloadKey]);

  const update = (key: keyof EventSearchParams, value: string) => setFilters((f) => ({ ...f, [key]: value }));

  async function confirmBooking(tickets: number) {
    if (!selected) return;
    try {
      await api.book(selected.id, tickets);
    } catch (err) {
      setReloadKey((k) => k + 1); // seats may have changed; refresh the list behind the dialog
      throw err;
    }
    notify(`Booked ${tickets} ticket${tickets === 1 ? '' : 's'} for ${selected.name}.`);
    setSelected(null);
    setReloadKey((k) => k + 1);
  }

  return (
    <>
      <h1 className="text-4xl font-bold md:text-5xl">What's on</h1>
      <p className="mt-2 text-lg text-muted">Pick an event, choose how many tickets you need, and you're set.</p>

      <form className="mt-6 rounded-2xl border border-line bg-ticket p-4" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <label htmlFor="q" className="sr-only">Search by event name</label>
            <input id="q" type="search" className={inputClass} placeholder="Search by event name" value={filters.name ?? ''} onChange={(e) => update('name', e.target.value)} />
          </div>
          <button type="button" className={btnSecondary} aria-expanded={showMore} onClick={() => setShowMore((s) => !s)}>
            {showMore ? 'Hide filters' : 'More filters'}
          </button>
          {hasFilters(filters) && <button type="button" className={btnSecondary} onClick={() => setFilters({})}>Clear all</button>}
        </div>

        {showMore && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="venue" className={labelClass}>Venue</label>
              <input id="venue" className={inputClass} value={filters.venue ?? ''} onChange={(e) => update('venue', e.target.value)} />
            </div>
            <div>
              <label htmlFor="category" className={labelClass}>Category</label>
              <select id="category" className={`${inputClass} capitalize`} value={filters.category ?? ''} onChange={(e) => update('category', e.target.value)}>
                <option value="">Any category</option>
                {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="hidden lg:block" />
            <div>
              <label htmlFor="dateFrom" className={labelClass}>From date</label>
              <input id="dateFrom" type="date" className={inputClass} value={filters.dateFrom ?? ''} onChange={(e) => update('dateFrom', e.target.value)} />
            </div>
            <div>
              <label htmlFor="dateTo" className={labelClass}>To date</label>
              <input id="dateTo" type="date" className={inputClass} value={filters.dateTo ?? ''} onChange={(e) => update('dateTo', e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="minPrice" className={labelClass}>Min price (₹)</label>
                <input id="minPrice" type="number" min={0} className={inputClass} value={filters.minPrice ?? ''} onChange={(e) => update('minPrice', e.target.value)} />
              </div>
              <div>
                <label htmlFor="maxPrice" className={labelClass}>Max price (₹)</label>
                <input id="maxPrice" type="number" min={0} className={inputClass} value={filters.maxPrice ?? ''} onChange={(e) => update('maxPrice', e.target.value)} />
              </div>
            </div>
          </div>
        )}
      </form>

      <section aria-live="polite" className="mt-8">
        {error && <p role="alert" className="rounded-lg bg-danger/10 p-4 text-danger">{error}</p>}
        {!error && events === null && <p className="text-muted">Loading events…</p>}
        {!error && events?.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line p-8 text-center text-muted">
            {hasFilters(filters) ? 'No events match those filters. Try widening your search.' : 'No upcoming events yet. Check back soon.'}
          </p>
        )}
        <div className="grid gap-5 xl:grid-cols-2">
          {events?.map((event) => <EventCard key={event.id} event={event} onBook={setSelected} />)}
        </div>
      </section>

      {selected && <BookModal event={selected} onClose={() => setSelected(null)} onConfirm={confirmBooking} />}
    </>
  );
}
