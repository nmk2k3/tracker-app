// Finance query hooks on the real migrations (AD-9): the entry sheet's ordered categories
// and default wallet, and whether Home has any entry, kept live by table changes.
import { act, renderHook } from '@testing-library/react-native';

import { checkDayChange, setClock } from '../../../core/domain/calendar';
import { runInTransaction } from '../../../platform/db';
import { setDatabase } from '../../../platform/db/database';
import { emitDatabaseChange } from '../../../platform/db/expo-sqlite-mock';
import { createTestDatabase, type NodeDatabase } from '../../../platform/db/node';
import { insertWallet } from '../infra/wallet-repository';
import { completeSetup } from './complete-setup';
import { seedFinance } from './ensure-seeded';
import { logEntry } from './log-entry';
import { useEntrySheetData, useHasEntries, useHomeData } from './queries';

jest.mock('expo-sqlite', () => jest.requireActual('../../../platform/db/expo-sqlite-mock'));

describe('finance query hooks', () => {
  let db: NodeDatabase;
  let cashId: string;

  beforeEach(() => {
    db = createTestDatabase();
    setClock(() => new Date(2026, 11, 6, 12, 0));
    seedFinance();
    const setup = completeSetup({
      language: 'vi',
      currency: 'VND',
      cashOpeningBalance: 0,
      cashStartDate: '2026-12-01',
    });
    if (!setup.ok) throw new Error(setup.code);
    cashId = setup.value.id;
  });

  afterEach(() => {
    setClock(null);
    db.$client.close();
    setDatabase(null);
  });

  const categoryId = (key: string) =>
    (db.$client.prepare('SELECT id FROM fin_category WHERE key = ?').get(key) as { id: string }).id;

  it('useEntrySheetData: seeded chips in order with i18n label keys, and the cash wallet by default', async () => {
    const { result } = await renderHook(() => useEntrySheetData());
    expect(result.current.loaded).toBe(true);
    expect(result.current.categories.map((c) => c.key)).toEqual([
      'food',
      'transport',
      'shopping',
      'bills',
      'entertainment',
      'salary',
      'other',
      'other_income',
    ]);
    expect(result.current.categories[0]).toEqual({
      id: categoryId('food'),
      key: 'food',
      kind: 'expense',
      icon: 'fork-knife',
      labelKey: 'finance.category.food',
      label: null,
    });
    expect(result.current.defaultWallet).toEqual({ id: cashId, labelKey: 'finance.wallet.cash', name: null });
    expect(result.current.activeWalletCount).toBe(1);
  });

  it('re-orders by usage and follows the last-used wallet after an entry is logged', async () => {
    const bank = runInTransaction((tx) =>
      insertWallet(tx, { key: null, name: 'Bank', type: 'bank', openingBalance: 0, startDate: '2026-12-01' }),
    );
    const { result } = await renderHook(() => useEntrySheetData());
    // The bank wallet appeared before the first read: two active wallets, cash (oldest) first.
    expect(result.current.activeWalletCount).toBe(2);
    expect(result.current.defaultWallet?.id).toBe(cashId);

    expect(logEntry({ amount: 1000, walletId: bank.id, categoryId: categoryId('bills') }).ok).toBe(true);
    expect(logEntry({ amount: 1000, walletId: bank.id, categoryId: categoryId('salary') }).ok).toBe(true);
    await act(async () => emitDatabaseChange('entry', 'fin_entry', 'setting'));
    expect(result.current.categories.map((c) => c.key)).toEqual([
      'bills',
      'food',
      'transport',
      'shopping',
      'entertainment',
      'salary',
      'other',
      'other_income',
    ]);
    expect(result.current.defaultWallet).toEqual({ id: bank.id, labelKey: null, name: 'Bank' });
  });

  it('drops an archived category from the chips once its table changes', async () => {
    const { result } = await renderHook(() => useEntrySheetData());
    db.$client.prepare(`UPDATE fin_category SET archived_at = 'x' WHERE key = 'shopping'`).run();
    await act(async () => emitDatabaseChange('fin_category'));
    expect(result.current.categories.map((c) => c.key)).not.toContain('shopping');
  });

  it('useHasEntries: false from the first render, true once an entry exists, false when tombstoned', async () => {
    const seen: (boolean | undefined)[] = [];
    const { result } = await renderHook(() => {
      const value = useHasEntries();
      seen.push(value);
      return value;
    });
    expect(seen[0]).toBe(false);
    expect(result.current).toBe(false);

    expect(logEntry({ amount: 25000, walletId: cashId }).ok).toBe(true);
    await act(async () => emitDatabaseChange('entry'));
    expect(result.current).toBe(true);

    db.$client.prepare(`UPDATE entry SET deleted_at = '2026-12-06T00:00:00.000Z'`).run();
    await act(async () => emitDatabaseChange('entry'));
    expect(result.current).toBe(false);
  });
});

describe('useHomeData (AD-6, AD-14, AD-21)', () => {
  let db: NodeDatabase;
  let cashId: string;

  beforeEach(() => {
    db = createTestDatabase();
    setClock(() => new Date(2026, 11, 12, 12, 0));
    checkDayChange();
    seedFinance();
    const setup = completeSetup({
      language: 'vi',
      currency: 'VND',
      cashOpeningBalance: 1_500_000,
      cashStartDate: '2026-12-06',
    });
    if (!setup.ok) throw new Error(setup.code);
    cashId = setup.value.id;
  });

  afterEach(() => {
    setClock(null);
    db.$client.close();
    setDatabase(null);
  });

  const categoryId = (key: string) =>
    (db.$client.prepare('SELECT id FROM fin_category WHERE key = ?').get(key) as { id: string }).id;
  const log = (amount: number, occurredOn: string, key = 'food', note: string | null = null) => {
    const result = logEntry({ amount, walletId: cashId, categoryId: categoryId(key), occurredOn, note });
    if (!result.ok) throw new Error(result.code);
    return result.value.id;
  };

  it('setup only: money left is the opening balance, nothing spent, no days', async () => {
    const { result } = await renderHook(() => useHomeData());
    expect(result.current).toEqual({
      loaded: true,
      moneyLeft: 1_500_000,
      spentThisMonth: 0,
      days: [],
      hasEntries: false,
      today: '2026-12-12',
    });
  });

  it('derives the figures and the feed from the live rows, with labels, and follows a new save', async () => {
    const early = log(50_000, '2026-12-04');
    log(30_000, '2026-12-07', 'transport', 'Grab');
    log(2_000_000, '2026-12-07', 'salary');
    log(9_000, '2026-11-30');
    const gone = log(1_000, '2026-12-07');
    db.$client.prepare('UPDATE entry SET deleted_at = ? WHERE id = ?').run('2026-12-12T00:00:00.000Z', gone);
    const { result } = await renderHook(() => useHomeData());

    // 1,500,000 − 30,000 + 2,000,000: the 12-04 and 11-30 rows predate the cash start date.
    expect(result.current.moneyLeft).toBe(3_470_000);
    // 50,000 + 30,000: before-start rows count, last month and the tombstone do not.
    expect(result.current.spentThisMonth).toBe(80_000);
    expect(result.current.days.map((day) => [day.date, day.total])).toEqual([
      ['2026-12-07', 30_000],
      ['2026-12-04', 50_000],
      ['2026-11-30', 9_000],
    ]);
    const [salary, grab] = result.current.days[0].rows;
    expect(salary).toMatchObject({
      type: 'entry',
      kind: 'income',
      value: 2_000_000,
      icon: 'briefcase',
      category: { labelKey: 'finance.category.salary', label: null },
      wallet: { labelKey: 'finance.wallet.cash', label: null },
    });
    expect(grab).toMatchObject({ kind: 'expense', note: 'Grab', icon: 'bus' });
    expect(result.current.days[1].rows[0].id).toBe(early);

    log(25_000, '2026-12-12');
    await act(async () => emitDatabaseChange('entry', 'fin_entry', 'setting'));
    expect(result.current.moneyLeft).toBe(3_445_000);
    expect(result.current.spentThisMonth).toBe(105_000);
    expect(result.current.days[0]).toMatchObject({ date: '2026-12-12', total: 25_000 });
    expect(result.current.hasEntries).toBe(true);
  });

  it('keeps the latest 7 logged days only', async () => {
    for (const day of [1, 2, 3, 5, 6, 8, 9, 10, 11]) log(1_000, `2026-12-${String(day).padStart(2, '0')}`);
    const { result } = await renderHook(() => useHomeData());
    expect(result.current.days.map((day) => day.date)).toEqual([
      '2026-12-11',
      '2026-12-10',
      '2026-12-09',
      '2026-12-08',
      '2026-12-06',
      '2026-12-05',
      '2026-12-03',
    ]);
    expect(result.current.spentThisMonth).toBe(9_000);
  });

  it('follows a wallet change and a renamed category', async () => {
    log(10_000, '2026-12-12');
    const { result } = await renderHook(() => useHomeData());
    db.$client.prepare('UPDATE fin_wallet SET opening_balance = 2000000, name = ? WHERE id = ?').run('Ví', cashId);
    db.$client.prepare(`UPDATE fin_category SET label = 'Phở' WHERE key = 'food'`).run();
    await act(async () => emitDatabaseChange('fin_wallet', 'fin_category'));
    expect(result.current.moneyLeft).toBe(1_990_000);
    expect(result.current.days[0].rows[0]).toMatchObject({
      category: { labelKey: null, label: 'Phở' },
      wallet: { labelKey: null, label: 'Ví' },
    });
  });

  it('spent this month resets when the day change brings a new month', async () => {
    log(40_000, '2026-12-12');
    const { result } = await renderHook(() => useHomeData());
    expect(result.current.spentThisMonth).toBe(40_000);
    setClock(() => new Date(2027, 0, 1, 0, 0, 1));
    await act(async () => {
      checkDayChange();
    });
    expect(result.current.spentThisMonth).toBe(0);
    expect(result.current.today).toBe('2027-01-01');
    expect(result.current.moneyLeft).toBe(1_460_000);
  });
});
