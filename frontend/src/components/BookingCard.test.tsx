import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { makeBooking } from '../test/fixtures';
import { BookingCard } from './BookingCard';

describe('BookingCard', () => {
  it('shows the booking summary', () => {
    render(<BookingCard booking={makeBooking()} onCancel={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText(/2 tickets/i)).toBeInTheDocument();
    expect(screen.getByText('₹500.00')).toBeInTheDocument();
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });

  it('offers Cancel on a booking that can still be cancelled, with a confirmation step', async () => {
    const onCancel = vi.fn().mockResolvedValue(undefined);
    render(<BookingCard booking={makeBooking()} onCancel={onCancel} />);

    await userEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(onCancel).not.toHaveBeenCalled(); // needs confirmation first

    await userEvent.click(screen.getByRole('button', { name: /yes, cancel/i }));
    expect(onCancel).toHaveBeenCalledWith('booking-1');
  });

  it('lets the user back out of a cancellation', async () => {
    const onCancel = vi.fn();
    render(<BookingCard booking={makeBooking()} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
    await userEvent.click(screen.getByRole('button', { name: /keep booking/i }));
    expect(screen.getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('hides Cancel for an already cancelled booking', () => {
    render(<BookingCard booking={makeBooking({ status: 'CANCELLED', cancellable: false })} onCancel={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('hides Cancel once the event has started', () => {
    render(<BookingCard booking={makeBooking({ cancellable: false })} onCancel={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });
});
