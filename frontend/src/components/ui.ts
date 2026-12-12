/** Shared Tailwind class strings so buttons and fields look the same everywhere. */
const btn =
  'inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

export const btnPrimary = `${btn} bg-action text-white hover:bg-action-dark disabled:hover:bg-action`;
export const btnSecondary = `${btn} border border-line bg-ticket text-ink hover:bg-paper`;
export const btnDanger = `${btn} bg-danger text-white hover:opacity-90`;
export const inputClass =
  'w-full rounded-lg border border-line bg-ticket px-3 py-2 text-ink placeholder:text-muted/70';
export const labelClass = 'mb-1 block text-sm font-medium';
