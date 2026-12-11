// The sticky date (CAP-2, AD-7, AD-9): the one store of the day new entries are logged on,
// read by the entry sheet and the Home day switcher (and the transfer sheet, Epic 3).
// It is written on selection, not on save: a date chip or the inline picker in create
// mode, "Về hôm nay", and the reset. It starts on today at a cold start, resets to the new
// today whenever the calendar's day changes, and is never persisted.
import { create } from 'zustand';

import { onDayChange, today } from '../app/calendar';

export type StickyDateState = {
  /** Local `YYYY-MM-DD`. */
  date: string;
  /**
   * The day the Home day switcher is sliding to, while it slides: the pill's fill and
   * "↺ Hôm nay" follow it, so they change with the motion. Not the sticky date itself.
   */
  landing: string | null;
  /** A chip or picker selection, or a day-switcher step as it lands. */
  select: (date: string) => void;
  /** A day-switcher slide towards `date` has started. */
  land: (date: string) => void;
  /** "Về hôm nay" and the day-change reset. */
  resetToToday: () => void;
};

export const useStickyDate = create<StickyDateState>()((set) => ({
  date: today(),
  landing: null,
  select: (date) => set({ date, landing: null }),
  land: (date) => set({ landing: date }),
  resetToToday: () => set({ date: today(), landing: null }),
}));

// For the app's lifetime: the store lives as long as the module does.
onDayChange(() => useStickyDate.getState().resetToToday());
