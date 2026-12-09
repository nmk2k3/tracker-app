import { isLocalDate, setClock, today, toLocalDate } from './calendar';

describe('calendar (AD-7)', () => {
  afterEach(() => setClock(null));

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
});
