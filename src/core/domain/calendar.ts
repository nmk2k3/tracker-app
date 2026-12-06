// The calendar (AD-7): the only source of "today". The clock is injectable so tests can
// pin the date; nothing here derives a calendar date from `toISOString()`.

export type Clock = () => Date;

const systemClock: Clock = () => new Date();
let clock: Clock = systemClock;

/** Replaces the clock (tests). `null` restores the system clock. */
export function setClock(next: Clock | null): void {
  clock = next ?? systemClock;
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** The local calendar date of `date` as `YYYY-MM-DD`, in the device time zone. */
export function toLocalDate(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today as a local `YYYY-MM-DD`. */
export function today(): string {
  return toLocalDate(clock());
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function daysInMonth(year: number, month: number): number {
  if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** True for a real calendar date written `YYYY-MM-DD`. */
export function isLocalDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}
