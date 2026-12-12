import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { makeEvent } from '../test/fixtures';
import { BookModal } from './BookModal';

const setup = (onConfirm = vi.fn().mockResolvedValue(undefined), seats = 10) => {
  render(<BookModal event={makeEvent({ seatsAvailable: seats })} onClose={() => {}} onConfirm={onConfirm} />);
  return { onConfirm, input: screen.getByLabelText(/number of tickets/i) as HTMLInputElement };
};

describe('BookModal', () => {
  it('starts at one ticket and shows the total', () => {
    const { input } = setup();
    expect(input.value).toBe('1');
    expect(screen.getByText('₹250.00', { selector: '[data-testid="total"]' })).toBeInTheDocument();
  });

  it('updates the total when the quantity changes', async () => {
    const { input } = setup();
    await userEvent.clear(input);
    await userEvent.type(input, '3');
    expect(screen.getByTestId('total')).toHaveTextContent('₹750.00');
  });

  it('supports the plus and minus buttons within the limits', async () => {
    const { input } = setup(undefined, 2);
    await userEvent.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(input.value).toBe('2');
    await userEvent.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(input.value).toBe('2'); // capped at seats available
    await userEvent.click(screen.getByRole('button', { name: /decrease tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /decrease tickets/i }));
    expect(input.value).toBe('1'); // never below 1
  });

  it.each(['0', '-2', '1.5'])('blocks confirming %s tickets', async (value) => {
    const { input, onConfirm } = setup();
    await userEvent.clear(input);
    await userEvent.type(input, value);
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
    expect(screen.getByText(/whole number of at least 1/i)).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('blocks confirming more tickets than seats and says how many are left', async () => {
    const { input } = setup(undefined, 4);
    await userEvent.clear(input);
    await userEvent.type(input, '5');
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
    expect(screen.getByText(/only 4 seats left/i)).toBeInTheDocument();
  });

  it('confirms with the chosen number of tickets', async () => {
    const { input, onConfirm } = setup();
    await userEvent.clear(input);
    await userEvent.type(input, '2');
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the server error when booking fails', async () => {
    const { onConfirm } = setup(vi.fn().mockRejectedValue(new Error('Only 1 seat(s) available')));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat(s) available');
  });
});
