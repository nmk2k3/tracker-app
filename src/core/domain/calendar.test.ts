import {
  addDays,
  checkDayChange,
  daysInMonth,
  fixedOffset,
  isLocalDate,
  monthKey,
  monthWeeks,
  onDayChange,
  setClock,
  setTimeZone,
  today,
  toLocalDate,
  weekStart,
} from './calendar';

const at = (iso: string) => () => new Date(iso);

describe('calendar (AD-7)', () => {
  afterEach(() => {
    setClock(null);
    setTimeZone(null);
  });

  it('returns the injected local date', () => {
    setClock(() => new Date(2026, 11, 3, 23, 59, 59));
    expect(today()).toBe('2026-12-03');
    setClock(() => new Date(2026, 0, 1, 0, 0, 0));
    expect(today()).toBe('2026-01-01');
  });

  it('uses the local day, not the UTC one', () => {
    // 00:30 local on Dec 3 is still Dec 2 in UTC for zones east of UTC.
    const local = new Date(2026, 11, 3, 0, 30);
    expect(toLocalDate(local)).toBe('2026-12-03');
    setClock(() => local);
    expect(today()).toBe('2026-12-03');
  });

  it('falls back to the system clock', () => {
    setClock(null);
    expect(today()).toBe(toLocalDate(new Date()));
  });

  // TC-1 / P0-012: at UTC+7 from 00:00 to 06:59 local, the UTC date is still yesterday.
  it.each([
    ['2026-12-09T17:00:00Z', '2026-12-10'], // 00:00 local
    ['2026-12-09T17:30:00Z', '2026-12-10'], // 00:30 local
    ['2026-12-09T23:59:59Z', '2026-12-10'], // 06:59:59 local
    ['2026-12-10T00:00:00Z', '2026-12-10'], // 07:00 local
    ['2026-12-09T16:59:59Z', '2026-12-09'], // 23:59:59 local, the evening before
    ['2026-12-31T17:00:00Z', '2027-01-01'], // new year at midnight local
    ['2024-02-28T17:00:00Z', '2024-02-29'], // leap day
    ['2026-02-28T17:00:00Z', '2026-03-01'], // no leap day
  ])('at UTC+7, %s is %s', (instant, expected) => {
    setTimeZone(fixedOffset(420));
    setClock(at(instant));
    expect(today()).toBe(expected);
  });

  it('follows a zone west of UTC, and the device zone again after a reset', () => {
    setTimeZone(fixedOffset(-300));
    expect(toLocalDate(new Date('2026-12-10T03:00:00Z'))).toBe('2026-12-09');
    setTimeZone(null);
    const local = new Date(2026, 11, 3, 0, 30);
    expect(toLocalDate(local)).toBe('2026-12-03');
  });

  it.each([
    ['2026-12-03', true],
    ['2024-02-29', true],
    ['2000-02-29', true],
    ['1900-02-29', false],
    ['2026-02-29', false],
    ['2026-04-31', false],
    ['2026-13-01', false],
    ['2026-00-01', false],
    ['2026-12-00', false],
    ['2026-1-1', false],
    ['2026-12-03T00:00:00Z', false],
    ['', false],
    [20261203, false],
    [null, false],
  ])('isLocalDate(%p) is %p', (value, expected) => {
    expect(isLocalDate(value)).toBe(expected);
  });

  it.each([
    [2024, 2, 29],
    [2026, 2, 28],
    [2000, 2, 29],
    [1900, 2, 28],
    [2026, 4, 30],
    [2026, 12, 31],
  ])('daysInMonth(%i, %i) is %i', (year, month, days) => {
    expect(daysInMonth(year, month)).toBe(days);
  });
});

describe('addDays (P0-013)', () => {
  it.each([
    ['2024-03-01', -1, '2024-02-29'],
    ['2026-03-01', -1, '2026-02-28'],
    ['2026-01-01', -1, '2025-12-31'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-12-10', 0, '2026-12-10'],
    ['2026-12-10', -2, '2026-12-08'],
    ['2026-11-30', 1, '2026-12-01'],
    ['2026-12-10', 365, '2027-12-10'],
  ])('addDays(%s, %i) is %s', (date, days, expected) => {
    expect(addDays(date, days)).toBe(expected);
  });

  it('is independent of the device zone', () => {
    const original = process.env.TZ;
    process.env.TZ = 'Pacific/Kiritimati';
    try {
      expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
      process.env.TZ = 'Pacific/Pago_Pago';
      expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    } finally {
      process.env.TZ = original;
    }
  });

  it('rejects a date that is not YYYY-MM-DD', () => {
    expect(() => addDays('2026-02-30', 1)).toThrow(RangeError);
    expect(() => weekStart('soon')).toThrow(RangeError);
  });
});

describe('weekStart (Monday first)', () => {
  it.each([
    ['2026-12-07', '2026-12-07'], // Monday
    ['2026-12-10', '2026-12-07'], // Thursday
    ['2026-12-13', '2026-12-07'], // Sunday belongs to the week before it
    ['2027-01-01', '2026-12-28'], // across the year
    ['2024-03-01', '2024-02-26'], // across a leap February
  ])('weekStart(%s) is %s', (date, expected) => {
    expect(weekStart(date)).toBe(expected);
  });
});

describe('monthWeeks', () => {
  it('lays out February 2026, Sunday the 1st, with six leading nulls', () => {
    const weeks = monthWeeks(2026, 2);
    // 1 Feb 2026 is a Sunday: six empty cells before it.
    expect(weeks[0]).toEqual([null, null, null, null, null, null, '2026-02-01']);
    expect(weeks[1][0]).toBe('2026-02-02');
    expect(weeks.at(-1)).toEqual([
      '2026-02-23',
      '2026-02-24',
      '2026-02-25',
      '2026-02-26',
      '2026-02-27',
      '2026-02-28',
      null,
    ]);
    expect(weeks).toHaveLength(5);
  });

  it('lays out December 2026, Tuesday the 1st, with nulls after the 31st', () => {
    const weeks = monthWeeks(2026, 12);
    expect(weeks[0]).toEqual([
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(weeks.at(-1)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
    expect(weeks).toHaveLength(5);
  });

  it('has rows of seven, every day once, a leap February included', () => {
    for (const [year, month] of [
      [2024, 2],
      [2026, 3],
      [2027, 8],
    ]) {
      const weeks = monthWeeks(year, month);
      for (const week of weeks) expect(week).toHaveLength(7);
      expect(weeks.flat().filter((cell) => cell !== null)).toHaveLength(daysInMonth(year, month));
      for (const week of weeks)
        for (const cell of week) if (cell !== null) expect(weekStart(cell)).toBe(weekStart(week.find(Boolean)!));
    }
    // A month that starts on Monday has no leading null.
    expect(monthWeeks(2026, 6)[0][0]).toBe('2026-06-01');
  });
});

describe('onDayChange', () => {
  let now: Date;
  // Every subscription a test makes, removed afterwards even when the test fails.
  let stops: (() => void)[] = [];
  const listen = (listener: (day: string) => void) => {
    const stop = onDayChange(listener);
    stops.push(stop);
    return stop;
  };

  beforeEach(() => {
    jest.useFakeTimers();
    setTimeZone(fixedOffset(420));
    now = new Date('2026-12-10T10:00:00Z'); // 17:00 at UTC+7
    setClock(() => now);
    // Record the current day as the last one seen.
    checkDayChange();
  });

  afterEach(() => {
    for (const stop of stops) stop();
    stops = [];
    jest.useRealTimers();
    setClock(null);
    setTimeZone(null);
  });

  it('fires once when the day moved on, never on the same day', () => {
    const listener = jest.fn();
    const stop = listen(listener);
    expect(checkDayChange()).toBe(false);
    now = new Date('2026-12-10T16:59:00Z'); // 23:59 local
    expect(checkDayChange()).toBe(false);
    now = new Date('2026-12-10T17:05:00Z'); // 00:05 local on the 11th
    expect(checkDayChange()).toBe(true);
    expect(checkDayChange()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith('2026-12-11');
    stop();
  });

  it('fires from the midnight timer while there are listeners', () => {
    const listener = jest.fn();
    const stop = listen(listener);
    // Seven hours to midnight at UTC+7; the timer fires a second after it.
    now = new Date('2026-12-10T16:59:59Z');
    jest.advanceTimersByTime(7 * 3_600_000 - 1_000);
    expect(listener).not.toHaveBeenCalled();
    now = new Date('2026-12-10T17:00:01Z');
    jest.advanceTimersByTime(2_000);
    expect(listener).toHaveBeenCalledWith('2026-12-11');
    // It schedules the next midnight.
    now = new Date('2026-12-11T17:00:01Z');
    jest.advanceTimersByTime(24 * 3_600_000);
    expect(listener).toHaveBeenLastCalledWith('2026-12-12');
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
  });

  it('a timer that fires early finds the same day and waits again', () => {
    const listener = jest.fn();
    const stop = listen(listener);
    // The clock stays put while the timer fires: no new day, no call.
    jest.advanceTimersByTime(7 * 3_600_000 + 1_000);
    expect(listener).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(1);
    stop();
  });

  it('stops the timer when the last listener leaves, and unsubscribed listeners hear nothing', () => {
    const first = jest.fn();
    const second = jest.fn();
    const stopFirst = listen(first);
    const stopSecond = listen(second);
    expect(jest.getTimerCount()).toBe(1);
    stopFirst();
    expect(jest.getTimerCount()).toBe(1);
    now = new Date('2026-12-11T10:00:00Z');
    checkDayChange();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('2026-12-11');
    stopSecond();
    expect(jest.getTimerCount()).toBe(0);
  });
});

describe('monthKey', () => {
  it('buckets a date by its month, across month and year edges', () => {
    expect(monthKey('2026-11-30')).toBe('2026-11');
    expect(monthKey('2026-12-01')).toBe('2026-12');
    expect(monthKey('2027-01-01')).toBe('2027-01');
  });

  it('rejects a date that is not a calendar day', () => {
    expect(() => monthKey('2026-02-30')).toThrow(RangeError);
  });
});
