// The calendar (AD-7): the only source of "today", day offsets, weeks (Monday first) and
// month grids. The clock and the time zone are injectable so tests can pin the date and
// the zone; nothing here derives a calendar date from `toISOString()`.
// `onDayChange` tells listeners that `today()` moved on: `checkDayChange()` is called when
// the app returns to the foreground, and a midnight timer runs while anyone listens.

export type Clock = () => Date;

/** Minutes east of UTC at an instant (UTC+7 is 420), like `-Date#getTimezoneOffset()`. */
export type TimeZone = (instant: Date) => number;

const systemClock: Clock = () => new Date();
let clock: Clock = systemClock;

/** The device's own zone, including its daylight-saving rules. */
const deviceZone: TimeZone = (instant) => -instant.getTimezoneOffset();
let zone: TimeZone = deviceZone;

/** Replaces the clock (tests). `null` restores the system clock. */
export function setClock(next: Clock | null): void {
  clock = next ?? systemClock;
}

/** Replaces the time zone (tests). `null` restores the device's. */
export function setTimeZone(next: TimeZone | null): void {
  zone = next ?? deviceZone;
}

/** A zone with a fixed offset, in minutes east of UTC. */
export function fixedOffset(minutes: number): TimeZone {
  return () => minutes;
}

const DAY_MS = 86_400_000;
const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** A `YYYY-MM-DD` from the UTC fields of a Date used purely as calendar arithmetic. */
function fromUtcFields(date: Date): string {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** The local calendar date of an instant as `YYYY-MM-DD`, in the calendar's time zone. */
export function toLocalDate(instant: Date): string {
  return fromUtcFields(new Date(instant.getTime() + zone(instant) * 60_000));
}

/** Today as a local `YYYY-MM-DD`. */
export function today(): string {
  return toLocalDate(clock());
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Days in a month (1–12) of a year. */
export function daysInMonth(year: number, month: number): number {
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

/** A UTC-field Date for calendar arithmetic only (no zone is involved). */
function utcDate(isoDate: string): Date {
  if (!isLocalDate(isoDate)) throw new RangeError(`calendar: expected a YYYY-MM-DD calendar date, got ${isoDate}`);
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

/** The date `days` days after (or before, when negative) a `YYYY-MM-DD` date. */
export function addDays(isoDate: string, days: number): string {
  const date = utcDate(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtcFields(date);
}

/** The month a `YYYY-MM-DD` date falls in, as `YYYY-MM`: the one key months are bucketed by. */
export function monthKey(isoDate: string): string {
  if (!isLocalDate(isoDate)) throw new RangeError(`calendar: expected a YYYY-MM-DD calendar date, got ${isoDate}`);
  return isoDate.slice(0, 7);
}

/** Days from Monday (0) to Sunday (6). */
function mondayIndex(date: Date): number {
  return (date.getUTCDay() + 6) % 7;
}

/** The Monday that starts the week holding a date (weeks start on Monday). */
export function weekStart(isoDate: string): string {
  return addDays(isoDate, -mondayIndex(utcDate(isoDate)));
}

/**
 * A month (1–12) as weeks of seven, Monday first: each cell is a `YYYY-MM-DD` of that
 * month, or null for a day of the month before or after.
 */
export function monthWeeks(year: number, month: number): (string | null)[][] {
  const first = `${pad(year, 4)}-${pad(month)}-01`;
  const lead = mondayIndex(utcDate(first));
  const count = daysInMonth(year, month);
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= count; day += 1) cells.push(`${pad(year, 4)}-${pad(month)}-${pad(day)}`);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

// --- Day change -------------------------------------------------------------------------

export type DayChangeListener = (today: string) => void;

const listeners = new Set<DayChangeListener>();
let lastDay: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

/** Milliseconds from now until the next local midnight in the calendar's zone. */
function msUntilMidnight(): number {
  const now = clock();
  const local = now.getTime() + zone(now) * 60_000;
  const intoDay = ((local % DAY_MS) + DAY_MS) % DAY_MS;
  return DAY_MS - intoDay;
}

function stopTimer(): void {
  if (timer !== null) clearTimeout(timer);
  timer = null;
}

function scheduleMidnight(): void {
  stopTimer();
  if (listeners.size === 0) return;
  // A little past midnight, so the new day has begun when it fires; a timer that fires
  // early (a zone change, a clock jump) simply finds the same day and schedules again.
  timer = setTimeout(() => {
    timer = null;
    checkDayChange();
    scheduleMidnight();
  }, msUntilMidnight() + 1_000);
  // Node (tests) would otherwise stay alive for the timer; React Native returns a number.
  (timer as { unref?: () => void }).unref?.();
}

/**
 * Compares `today()` with the day last seen and, when it moved on, notifies every
 * listener once with the new day. Returns whether it fired. The first call only records
 * the day.
 */
export function checkDayChange(): boolean {
  const now = today();
  if (lastDay === null || lastDay === now) {
    lastDay = now;
    return false;
  }
  lastDay = now;
  for (const listener of [...listeners]) listener(now);
  return true;
}

/** Calls `listener` with the new day whenever `today()` changes. Returns the unsubscribe. */
export function onDayChange(listener: DayChangeListener): () => void {
  if (lastDay === null) lastDay = today();
  listeners.add(listener);
  if (timer === null) scheduleMidnight();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stopTimer();
  };
}
