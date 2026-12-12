import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { makeEvent } from '../test/fixtures';
import { EventCard } from './EventCard';

const NOW = new Date('2026-06-01T10:00:00Z');

describe('EventCard', () => {
  it('shows the event details and price', () => {
    render(<EventCard event={makeEvent()} onBook={() => {}} now={NOW} />);
    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText('₹250.00')).toBeInTheDocument();
    expect(screen.getByText(/10 seats left/i)).toBeInTheDocument();
  });

  it('lets the user start booking an available event', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} onBook={onBook} now={NOW} />);

    await userEvent.click(screen.getByRole('button', { name: /book tickets/i }));
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables the Book button when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={() => {}} now={NOW} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables the Book button when the event has already started', () => {
    render(<EventCard event={makeEvent({ startsAt: '2026-05-31T18:00:00Z' })} onBook={() => {}} now={NOW} />);
    expect(screen.getByRole('button', { name: /already started/i })).toBeDisabled();
  });

  it('warns when only a few seats remain', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 3 })} onBook={() => {}} now={NOW} />);
    expect(screen.getByText(/only 3 left/i)).toBeInTheDocument();
  });
});
