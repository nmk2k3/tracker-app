// The feed contract (AD-21): one row union for every list of entries and transfers (Home,
// Day detail, Category entries, Wallet detail) and one way to group it by day. A day's
// total follows AD-6 (its expenses only), always over every row of that day. Between the
// logged days sit the gaps: runs of days with nothing logged, open slots to fill in.
import { addDays, weekStart } from '../../../core/domain/calendar';
import type { CategoryKind } from './category';
import { dayTotal } from './figures';

export type FeedEntry = {
  type: 'entry';
  id: string;
  /** Local `YYYY-MM-DD`. */
  occurredOn: string;
  /** UTC ISO-8601: orders rows within a day. */
  createdAt: string;
  kind: CategoryKind;
  /** Minor units, > 0; the sign comes from `kind`. */
  value: number;
  note: string | null;
  walletId: string;
  categoryId: string;
};

/** A wallet-to-wallet transfer (`fin_transfer`, Epic 3): grouped by day, never in a total (AD-4). */
export type FeedTransfer = {
  type: 'transfer';
  id: string;
  occurredOn: string;
  createdAt: string;
  /** Minor units, > 0. */
  amount: number;
  fromWalletId: string;
  toWalletId: string;
};

export type FeedRow = FeedEntry | FeedTransfer;

export type FeedDay<T extends FeedRow = FeedRow> = {
  /** Local `YYYY-MM-DD`. */
  date: string;
  /** Minor units: the day's expenses (AD-6). */
  total: number;
  /** Newest `createdAt` first. */
  rows: T[];
};

const newestFirst = (a: FeedRow, b: FeedRow) => {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  // UUIDv7 ids grow with time, so the id breaks a tie the same way.
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
};

/** Rows grouped by `occurredOn`, days newest first, rows within a day newest `createdAt` first. */
export function groupByDay<T extends FeedRow>(rows: readonly T[]): FeedDay<T>[] {
  const byDay = new Map<string, T[]>();
  for (const row of rows) {
    const day = byDay.get(row.occurredOn);
    if (day) day.push(row);
    else byDay.set(row.occurredOn, [row]);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, dayRows]) => ({
      date,
      total: dayTotal(
        dayRows.filter((row): row is T & FeedEntry => row.type === 'entry'),
        date,
      ),
      rows: [...dayRows].sort(newestFirst),
    }));
}

/**
 * Every row of the latest `count` logged days (a day with at least one entry or
 * transfer): the window is bounded by days, never by a number of rows.
 */
export function recentDays<T extends FeedRow>(rows: readonly T[], count: number): T[] {
  const days = [...new Set(rows.map((row) => row.occurredOn))].sort().reverse().slice(0, Math.max(0, count));
  const kept = new Set(days);
  return rows.filter((row) => kept.has(row.occurredOn));
}

/** A run of days with nothing logged, `from` to `to` inclusive (local `YYYY-MM-DD`, `from` ≤ `to`). */
export type FeedGap = { from: string; to: string };

/** A feed's days with the gaps between them, newest first. */
export type FeedSlot<T extends FeedRow = FeedRow> = { type: 'day'; day: FeedDay<T> } | { type: 'gap'; gap: FeedGap };

/**
 * `days` (newest first, as `groupByDay` returns them) with every run of unlogged days
 * between them, and the run from the newest logged day to yesterday. Today is never a
 * gap: it is still being lived. Nothing comes before the oldest day shown. With `shownFrom`
 * (Home's week strip shows those days), a run stops the day before it.
 */
export function withGaps<T extends FeedRow>(
  days: readonly FeedDay<T>[],
  today: string,
  shownFrom?: string,
): FeedSlot<T>[] {
  const slots: FeedSlot<T>[] = [];
  let newer = shownFrom !== undefined && shownFrom < today ? shownFrom : today;
  for (const day of days) {
    const from = addDays(day.date, 1);
    const to = addDays(newer, -1);
    if (from <= to) slots.push({ type: 'gap', gap: { from, to } });
    slots.push({ type: 'day', day });
    newer = day.date < newer ? day.date : newer;
  }
  return slots;
}

/** A day of Home's week strip. */
export type WeekDay = {
  /** Local `YYYY-MM-DD`. */
  date: string;
  /** At least one entry or transfer that day. */
  logged: boolean;
  isToday: boolean;
  /** After today: it cannot be logged yet (AD-7). */
  future: boolean;
};

/** The week holding `today`, Monday to Sunday (AD-7), each day marked from the feed's days. */
export function weekStrip(days: readonly FeedDay[], today: string): WeekDay[] {
  const logged = new Set(days.map((day) => day.date));
  const monday = weekStart(today);
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index);
    return { date, logged: logged.has(date), isToday: date === today, future: date > today };
  });
}
