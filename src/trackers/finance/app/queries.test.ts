// Finance query hooks on the real migrations (AD-9): the entry sheet's ordered categories
// and default wallet, and whether Home has any entry, kept live by table changes.
import { act, renderHook } from '@testing-library/react-native';

import { setClock } from '../../../core/domain/calendar';
import { runInTransaction } from '../../../platform/db';
import { setDatabase } from '../../../platform/db/database';
import { emitDatabaseChange } from '../../../platform/db/expo-sqlite-mock';
import { createTestDatabase, type NodeDatabase } from '../../../platform/db/node';
import { insertWallet } from '../infra/wallet-repository';
import { completeSetup } from './complete-setup';
import { seedFinance } from './ensure-seeded';
import { logEntry } from './log-entry';
import { useEntrySheetData, useHasEntries } from './queries';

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
    expect(result.current.defaultWallet).toEqual({
      id: cashId,
      labelKey: 'finance.wallet.cash',
      name: null,
      startDate: '2026-12-01',
    });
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
    expect(result.current.defaultWallet).toEqual({
      id: bank.id,
      labelKey: null,
      name: 'Bank',
      startDate: '2026-12-01',
    });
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
