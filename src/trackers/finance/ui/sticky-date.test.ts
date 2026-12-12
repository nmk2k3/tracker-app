// P1-006: the sticky date's writers, its cold-start value and its reset on a day change.
// Each test is a cold start: a fresh module registry holding the calendar and the store.
// eslint-disable-next-line import/no-restricted-paths -- test-only: pins the clock and the zone
import type * as Calendar from '../../../core/domain/calendar';
import type * as StickyDate from './sticky-date';

let now: Date;

function coldStart() {
  let calendar!: typeof Calendar;
  let store!: typeof StickyDate.useStickyDate;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports, import/no-restricted-paths -- test-only: a fresh calendar
    calendar = require('../../../core/domain/calendar');
    calendar.setTimeZone(calendar.fixedOffset(420));
    calendar.setClock(() => now);
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- a fresh store on that calendar
    store = (require('./sticky-date') as typeof StickyDate).useStickyDate;
  });
  return { calendar, store };
}

beforeEach(() => {
  now = new Date('2026-12-10T03:00:00Z'); // 10:00 on Dec 10 at UTC+7
});

describe('sticky date (CAP-2, AD-7)', () => {
  it('starts on today at a cold start', () => {
    expect(coldStart().store.getState().date).toBe('2026-12-10');
  });

  it('keeps a selection until something else writes it', () => {
    const { store } = coldStart();
    store.getState().select('2026-12-09');
    expect(store.getState().date).toBe('2026-12-09');
    store.getState().select('2026-12-01');
    expect(store.getState().date).toBe('2026-12-01');
    store.getState().resetToToday();
    expect(store.getState().date).toBe('2026-12-10');
  });

  it('resets to the new today when the day changes', () => {
    const { calendar, store } = coldStart();
    store.getState().select('2026-12-08');
    now = new Date('2026-12-10T17:00:05Z'); // 00:00:05 on Dec 11
    expect(calendar.checkDayChange()).toBe(true);
    expect(store.getState().date).toBe('2026-12-11');
  });

  it('is not reset on the same day', () => {
    const { calendar, store } = coldStart();
    store.getState().select('2026-12-08');
    now = new Date('2026-12-10T16:00:00Z'); // 23:00 on Dec 10
    expect(calendar.checkDayChange()).toBe(false);
    expect(store.getState().date).toBe('2026-12-08');
  });

  it('keeps the day a switcher slide is heading to apart from the date, until it lands', () => {
    const { store } = coldStart();
    expect(store.getState().landing).toBeNull();
    store.getState().land('2026-12-09');
    expect(store.getState().landing).toBe('2026-12-09');
    expect(store.getState().date).toBe('2026-12-10');
    store.getState().select('2026-12-09');
    expect(store.getState()).toMatchObject({ date: '2026-12-09', landing: null });
    store.getState().land('2026-12-08');
    store.getState().resetToToday();
    expect(store.getState()).toMatchObject({ date: '2026-12-10', landing: null });
  });
});
