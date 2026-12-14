// The feed contract (AD-21): grouping, ordering, the 7-logged-day window, and day totals
// over fixtures with transfers, which never count.
import { groupByDay, recentDays, weekStrip, withGaps, type FeedEntry, type FeedRow, type FeedTransfer } from './feed';

let seq = 0;
const stamp = (time: string) => `2026-12-12T${time}:00.000Z`;

const entry = (occurredOn: string, kind: 'income' | 'expense', value: number, time = '08:00'): FeedEntry => ({
  type: 'entry',
  id: `e${(seq += 1)}`,
  occurredOn,
  createdAt: stamp(time),
  kind,
  value,
  note: null,
  walletId: 'cash',
  categoryId: 'food',
});

const transfer = (occurredOn: string, amount: number, time = '08:00'): FeedTransfer => ({
  type: 'transfer',
  id: `t${(seq += 1)}`,
  occurredOn,
  createdAt: stamp(time),
  amount,
  fromWalletId: 'bank',
  toWalletId: 'cash',
});

describe('groupByDay', () => {
  it('groups by day, newest day first, rows newest created first', () => {
    const lunch = entry('2026-12-11', 'expense', 35_000, '12:00');
    const breakfast = entry('2026-12-11', 'expense', 20_000, '07:00');
    const move = transfer('2026-12-11', 100_000, '09:00');
    const salary = entry('2026-12-12', 'income', 9_000_000, '10:00');
    const days = groupByDay<FeedRow>([breakfast, salary, lunch, move]);
    expect(days.map((day) => day.date)).toEqual(['2026-12-12', '2026-12-11']);
    expect(days[1].rows).toEqual([lunch, move, breakfast]);
  });

  it('totals only the expenses of the day: income and transfers never count', () => {
    const rows: FeedRow[] = [
      entry('2026-12-10', 'expense', 35_000),
      entry('2026-12-10', 'expense', 15_000),
      entry('2026-12-10', 'income', 500_000),
      transfer('2026-12-10', 200_000),
    ];
    expect(groupByDay(rows)).toEqual([expect.objectContaining({ date: '2026-12-10', total: 50_000 })]);
  });

  it('a day with only income or transfers totals 0, and nothing in means no days', () => {
    expect(groupByDay([transfer('2026-12-09', 1_000), entry('2026-12-09', 'income', 2_000)])[0].total).toBe(0);
    expect(groupByDay([])).toEqual([]);
  });

  it('breaks a created_at tie by the newer id', () => {
    const a = { ...entry('2026-12-10', 'expense', 1), id: '0190-a' };
    const b = { ...entry('2026-12-10', 'expense', 2), id: '0190-b' };
    expect(groupByDay([a, b])[0].rows).toEqual([b, a]);
    expect(groupByDay([b, a])[0].rows).toEqual([b, a]);
  });
});

describe('recentDays', () => {
  it('keeps every row of the latest 7 logged days, across gaps, whatever the row count', () => {
    // 9 logged days with gaps; a transfer alone makes a logged day.
    const days = ['2026-11-20', '2026-11-25', '2026-11-28', '2026-12-01', '2026-12-02', '2026-12-05', '2026-12-08'];
    const rows: FeedRow[] = [
      entry('2026-11-01', 'expense', 1),
      entry('2026-11-15', 'expense', 1),
      ...days.flatMap((day) => [entry(day, 'expense', 1), entry(day, 'expense', 2), entry(day, 'income', 3)]),
      transfer('2026-12-10', 5),
    ];
    const kept = recentDays(rows, 7);
    expect([...new Set(kept.map((row) => row.occurredOn))].sort()).toEqual([...days.slice(1), '2026-12-10']);
    expect(kept).toHaveLength(6 * 3 + 1);
    expect(groupByDay(kept)).toHaveLength(7);
  });

  it('keeps everything with fewer logged days, and nothing for a count of 0', () => {
    const rows = [entry('2026-12-01', 'expense', 1), entry('2026-12-02', 'expense', 1)];
    expect(recentDays(rows, 7)).toEqual(rows);
    expect(recentDays(rows, 0)).toEqual([]);
  });
});

describe('withGaps', () => {
  const day = (date: string) => ({ date, total: 0, rows: [] });
  const shape = (slots: ReturnType<typeof withGaps>) =>
    slots.map((slot) => (slot.type === 'day' ? slot.day.date : `${slot.gap.from}..${slot.gap.to}`));

  it.each([
    ['nothing logged: no slots', [], []],
    ['logged today: no gap', ['2026-12-13'], ['2026-12-13']],
    ['logged yesterday: today is never a gap', ['2026-12-12'], ['2026-12-12']],
    ['one unlogged day before today', ['2026-12-11'], ['2026-12-12..2026-12-12', '2026-12-11']],
    [
      'runs between logged days and up to yesterday, none before the oldest',
      ['2026-12-08', '2026-12-06', '2026-12-05'],
      ['2026-12-09..2026-12-12', '2026-12-08', '2026-12-07..2026-12-07', '2026-12-06', '2026-12-05'],
    ],
    [
      'across a month and a year',
      ['2027-01-02', '2026-12-30'],
      ['2027-01-03..2027-01-12', '2027-01-02', '2026-12-31..2027-01-01', '2026-12-30'],
    ],
  ])('%s', (_, dates, expected) => {
    const now = dates[0]?.startsWith('2027') ? '2027-01-13' : '2026-12-13';
    expect(shape(withGaps(dates.map(day), now))).toEqual(expected);
  });

  it('with the week strip shown from a day, no run reaches into it', () => {
    const days = [day('2026-12-08'), day('2026-12-02')];
    // The strip shows Mon 7 to Sun 13: 9–12 and the run after 8 are its job.
    expect(shape(withGaps(days, '2026-12-13', '2026-12-07'))).toEqual([
      '2026-12-08',
      '2026-12-03..2026-12-06',
      '2026-12-02',
    ]);
    // A run that crosses into the strip is cut at its edge.
    expect(shape(withGaps([day('2026-12-03')], '2026-12-13', '2026-12-07'))).toEqual([
      '2026-12-04..2026-12-06',
      '2026-12-03',
    ]);
  });

  it('a day after today (a clock set back) makes no gap', () => {
    expect(shape(withGaps([day('2026-12-15'), day('2026-12-10')], '2026-12-13'))).toEqual([
      '2026-12-15',
      '2026-12-11..2026-12-12',
      '2026-12-10',
    ]);
  });
});

describe('weekStrip', () => {
  const day = (date: string) => ({ date, total: 0, rows: [] });

  it('is the week holding today, Monday first, marking logged days, today and the days after it', () => {
    // Sunday 13 Dec 2026: the week runs Mon 7 to Sun 13.
    const week = weekStrip([day('2026-12-13'), day('2026-12-08'), day('2026-12-06')], '2026-12-13');
    expect(week.map((d) => d.date)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
    expect(week.filter((d) => d.logged).map((d) => d.date)).toEqual(['2026-12-08', '2026-12-13']);
    expect(week.filter((d) => d.isToday).map((d) => d.date)).toEqual(['2026-12-13']);
    expect(week.some((d) => d.future)).toBe(false);
  });

  it('on a Wednesday the rest of the week is still to come; across a year end', () => {
    const week = weekStrip([], '2026-12-30');
    expect(week[0].date).toBe('2026-12-28');
    expect(week[6].date).toBe('2027-01-03');
    expect(week.map((d) => d.future)).toEqual([false, false, false, true, true, true, true]);
  });
});
