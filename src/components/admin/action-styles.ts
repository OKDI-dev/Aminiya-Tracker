/**
 * Row and toolbar buttons for admin tables.
 *
 * Fitts's law: every action is at least 40px tall, so it can be hit quickly
 * with a mouse or a thumb. Hick's law: the usual next step is the one filled
 * button in a row; alternatives are outlined; destructive actions are red and
 * kept apart from the others.
 */
const base =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50";

export const actionPrimary = `${base} bg-signal text-ink hover:bg-signal-hover`;
export const actionSecondary = `${base} border border-line bg-paper-raised text-ink-muted hover:border-ink/30 hover:text-ink`;
export const actionDanger = `${base} border border-red-200 bg-paper-raised text-red-700 hover:bg-red-50`;

/** Filter inputs and selects in admin list toolbars. */
export const filterControl =
  "min-h-10 w-full rounded-lg border border-line bg-paper-raised px-3 text-sm text-ink outline-none focus:border-signal focus:ring-2 focus:ring-signal/20 sm:w-auto";
