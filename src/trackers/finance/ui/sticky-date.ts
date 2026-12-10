// The sticky date (CAP-2, AD-7, AD-9): the one store of the day new entries are logged on,
// read by the entry sheet and the Home date-banner (and the transfer sheet, Epic 3).
// It is written on selection, not on save: a date chip or the inline picker in create
// mode, "Về hôm nay", and the reset. It starts on today at a cold start, resets to the new
// today whenever the calendar's day changes, and is never persisted.
import { create } from 'zustand';

import { onDayChange, today } from '../app/calendar';

export type StickyDateState = {
  /** Local `YYYY-MM-DD`. */
  date: string;
  /** A chip or picker selection. */
  select: (date: string) => void;
  /** "Về hôm nay" and the day-change reset. */
  resetToToday: () => void;
};

export const useStickyDate = create<StickyDateState>()((set) => ({
  date: today(),
  select: (date) => set({ date }),
  resetToToday: () => set({ date: today() }),
}));

// For the app's lifetime: the store lives as long as the module does.
onDayChange(() => useStickyDate.getState().resetToToday());
