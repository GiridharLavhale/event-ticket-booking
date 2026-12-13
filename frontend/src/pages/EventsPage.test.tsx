import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../api/client';
import { ToastProvider } from '../components/Toast';
import { makeEvent } from '../test/fixtures';
import { EventsPage } from './EventsPage';

vi.mock('../api/client', () => ({
  api: { listEvents: vi.fn(), searchEvents: vi.fn(), book: vi.fn() },
}));

const mocked = vi.mocked(api);
// The page uses the real clock, so these events must start far in the future.
const upcoming = (overrides = {}) => makeEvent({ startsAt: '2099-01-01T18:00:00.000Z', ...overrides });
const renderPage = () => render(<ToastProvider><EventsPage /></ToastProvider>);

describe('EventsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocked.listEvents.mockResolvedValue([
      upcoming(),
      upcoming({ id: 'event-2', code: 'SOLD', name: 'Sold Out Show', seatsAvailable: 0 }),
    ]);
  });

  it('shows the upcoming events', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('searches by name after the user stops typing', async () => {
    mocked.searchEvents.mockResolvedValue([upcoming({ name: 'Rock Night' })]);
    renderPage();
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.type(screen.getByRole('searchbox', { name: /search by event name/i }), 'rock');
    await waitFor(() => expect(mocked.searchEvents).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'rock' })), { timeout: 2000 });
  });

  it('shows a helpful message when nothing matches', async () => {
    mocked.searchEvents.mockResolvedValue([]);
    renderPage();
    await screen.findByRole('heading', { name: 'Rock Night' });
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(await screen.findByText(/no events match those filters/i, undefined, { timeout: 2000 })).toBeInTheDocument();
  });

  it('books tickets through the dialog and confirms with a message', async () => {
    mocked.book.mockResolvedValue({} as never);
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /book tickets/i }));

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(mocked.book).toHaveBeenCalledWith('event-1', 1);
    expect(await screen.findByText(/booked 1 ticket for rock night/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the dialog open and explains when the server rejects the booking', async () => {
    mocked.book.mockRejectedValue(new Error('Only 2 seat(s) available'));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /book tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 2 seat(s) available');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows an error when events cannot be loaded', async () => {
    mocked.listEvents.mockRejectedValue(new Error('Cannot reach the server'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  });
});
