// AD-6 figures, table-driven against hand-computed values (TEA P0-007, P0-008, P0-009):
// opening balances, income, expense, transfers in and out, rows before a wallet's start
// date, tombstoned rows and an archived wallet.
import {
  dayTotal,
  moneyLeft,
  spentInMonth,
  walletBalance,
  type FigureEntry,
  type FigureTransfer,
  type FigureWallet,
} from './figures';

const TOMBSTONE = '2026-12-11T00:00:00.000Z';

const wallets: Record<string, FigureWallet & { archivedAt?: string }> = {
  cash: { id: 'cash', openingBalance: 1_500_000, startDate: '2026-12-06' },
  bank: { id: 'bank', openingBalance: 200_000, startDate: '2026-12-01' },
  // Archived at 0: its income and expense cancel out (AD-6).
  momo: { id: 'momo', openingBalance: 0, startDate: '2026-12-01', archivedAt: '2026-12-04T00:00:00.000Z' },
  gone: { id: 'gone', openingBalance: 999_000, startDate: '2026-12-01', deletedAt: TOMBSTONE },
};

const entry = (walletId: string, kind: string, value: number, occurredOn: string, deletedAt?: string): FigureEntry => ({
  walletId,
  kind,
  value,
  occurredOn,
  deletedAt: deletedAt ?? null,
});

const entries: FigureEntry[] = [
  entry('cash', 'expense', 50_000, '2026-12-04'), // before cash's start: spending only
  entry('cash', 'expense', 5_000, '2026-11-30'), // before start, and last month
  entry('cash', 'expense', 30_000, '2026-12-07'),
  entry('cash', 'income', 100_000, '2026-12-08'),
  entry('cash', 'expense', 999_000, '2026-12-08', TOMBSTONE),
  entry('bank', 'expense', 20_000, '2026-12-02'),
  entry('bank', 'expense', 10_000, '2026-12-03', TOMBSTONE),
  entry('momo', 'income', 40_000, '2026-12-02'),
  entry('momo', 'expense', 40_000, '2026-12-03'),
];

const transfer = (
  from: string,
  to: string,
  amount: number,
  occurredOn: string,
  deletedAt?: string,
): FigureTransfer => ({
  fromWalletId: from,
  toWalletId: to,
  amount,
  occurredOn,
  deletedAt: deletedAt ?? null,
});

const transfers: FigureTransfer[] = [
  transfer('bank', 'cash', 60_000, '2026-12-09'),
  transfer('cash', 'bank', 15_000, '2026-12-10'),
  transfer('bank', 'cash', 1_000, '2026-12-10', TOMBSTONE),
  // Before cash's start, after bank's: only bank counts it.
  transfer('cash', 'bank', 2_000, '2026-12-05'),
];

describe('walletBalance (AD-6)', () => {
  it.each([
    // 1,500,000 − 30,000 + 100,000 + 60,000 − 15,000; the 12-04, 11-30 and 12-05 rows predate the start.
    ['cash', 1_615_000],
    // 200,000 − 20,000 − 60,000 + 15,000 + 2,000; the tombstoned expense is ignored.
    ['bank', 137_000],
    ['momo', 0],
  ])('%s → %d', (id, expected) => {
    expect(walletBalance(wallets[id], entries, transfers)).toBe(expected);
  });

  it.each([
    ['setup only', { id: 'w', openingBalance: 1_500_000, startDate: '2026-12-12' }, [], 1_500_000],
    [
      'before start_date',
      { id: 'w', openingBalance: 0, startDate: '2026-12-06' },
      [entry('w', 'expense', 50_000, '2026-12-04'), entry('w', 'expense', 30_000, '2026-12-07')],
      -30_000,
    ],
    [
      'the start date itself counts',
      { id: 'w', openingBalance: 10_000, startDate: '2026-12-06' },
      [entry('w', 'income', 5_000, '2026-12-06')],
      15_000,
    ],
    [
      'another wallet, an unknown kind and a null value change nothing',
      { id: 'w', openingBalance: 10_000, startDate: '2026-12-01' },
      [
        entry('x', 'expense', 5_000, '2026-12-06'),
        entry('w', 'note', 5_000, '2026-12-06'),
        { ...entry('w', 'expense', 0, '2026-12-06'), value: null },
      ],
      10_000,
    ],
  ] as const)('%s', (_, wallet, rows, expected) => {
    expect(walletBalance(wallet, rows)).toBe(expected);
  });
});

describe('moneyLeft (AD-6)', () => {
  it('sums every non-deleted wallet, archived ones included', () => {
    expect(moneyLeft(Object.values(wallets), entries, transfers)).toBe(1_615_000 + 137_000 + 0);
  });

  it.each([
    ['no wallet', [], 0],
    ['setup only', [{ id: 'cash', openingBalance: 1_500_000, startDate: '2026-12-12' }], 1_500_000],
  ] as const)('%s', (_, list, expected) => {
    expect(moneyLeft(list, [])).toBe(expected);
  });

  it('transfers between two counted wallets leave the total unchanged', () => {
    const pair = [wallets.bank, { ...wallets.cash, startDate: '2026-12-01' }];
    expect(moneyLeft(pair, [], transfers)).toBe(1_500_000 + 200_000);
  });
});

describe('spentInMonth (AD-6)', () => {
  it.each([
    // 50,000 + 30,000 + 20,000 + 40,000: before-start rows count; 11-30, income and tombstones do not.
    ['mixed rows', entries, '2026-12-12', 140_000],
    [
      'before start_date',
      [entry('w', 'expense', 50_000, '2026-12-04'), entry('w', 'expense', 30_000, '2026-12-07')],
      '2026-12-12',
      80_000,
    ],
    [
      'month edge',
      [entry('w', 'expense', 7_000, '2026-11-30'), entry('w', 'expense', 9_000, '2026-12-01')],
      '2026-12-12',
      9_000,
    ],
    [
      'a new year resets it',
      [entry('w', 'expense', 7_000, '2026-12-31'), entry('w', 'expense', 9_000, '2027-01-01')],
      '2027-01-01',
      9_000,
    ],
    ['setup only', [], '2026-12-12', 0],
  ] as const)('%s', (_, rows, day, expected) => {
    expect(spentInMonth(rows, day)).toBe(expected);
  });
});

describe('dayTotal (AD-6)', () => {
  it.each([
    // Two expenses; the income, the other day and the tombstone do not count.
    ['2026-12-08', 0],
    ['2026-12-03', 40_000],
    ['2026-12-04', 50_000],
    ['2026-12-01', 0],
  ])('%s → %d', (day, expected) => {
    expect(dayTotal(entries, day)).toBe(expected);
  });

  it('adds every expense of the day and nothing else', () => {
    const day = [
      entry('cash', 'expense', 35_000, '2026-12-12'),
      entry('bank', 'expense', 15_000, '2026-12-12'),
      entry('cash', 'income', 500_000, '2026-12-12'),
    ];
    expect(dayTotal(day, '2026-12-12')).toBe(50_000);
  });
});
