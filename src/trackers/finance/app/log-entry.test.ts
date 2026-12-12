// logEntry on the real migrations (CAP-1; AD-3, AD-5, AD-9, AD-10, AD-16; TEA P0-005,
// P0-006, P3-002): every row of the story's I/O matrix, the one-transaction rollback on a
// write fault, and `finance.lastWalletId`.
import { getSetting, setSetting } from '../../../core/app/setting-commands';
import { setClock } from '../../../core/domain/calendar';
import { runInTransaction } from '../../../platform/db';
import { setDatabase } from '../../../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../../../platform/db/node';
import { MAX_AMOUNT_MINOR } from '../domain/money';
import { insertWallet } from '../infra/wallet-repository';
import { completeSetup } from './complete-setup';
import { seedFinance } from './ensure-seeded';
import { logEntry } from './log-entry';

// Fault injection: the real repository unless a test says otherwise.
jest.mock('../infra/entry-repository', () => {
  const actual = jest.requireActual('../infra/entry-repository');
  return { ...actual, insertFinEntry: jest.fn(actual.insertFinEntry) };
});
const { insertFinEntry } = jest.requireMock('../infra/entry-repository') as { insertFinEntry: jest.Mock };
const realInsertFinEntry = jest.requireActual('../infra/entry-repository').insertFinEntry;

const TODAY = '2026-12-06';
const START = '2026-12-01';

type Row = Record<string, unknown>;
const rows = (db: NodeDatabase, table: string) =>
  db.$client.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all() as Row[];
const count = (db: NodeDatabase, table: string) =>
  (db.$client.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
const lastWalletId = () => {
  const stored = getSetting('finance.lastWalletId');
  return stored.ok ? stored.value : 'unreadable';
};

describe('logEntry', () => {
  let db: NodeDatabase;
  let cashId: string;
  let categories: Record<string, string>;

  beforeEach(() => {
    db = createTestDatabase();
    setClock(() => new Date(2026, 11, 6, 12, 15));
    seedFinance();
    const setup = completeSetup({ language: 'vi', currency: 'VND', cashOpeningBalance: 0, cashStartDate: START });
    if (!setup.ok) throw new Error(setup.code);
    cashId = setup.value.id;
    categories = Object.fromEntries(rows(db, 'fin_category').map((c) => [c.key as string, c.id as string]));
  });

  afterEach(() => {
    setClock(null);
    db.$client.close();
    setDatabase(null);
    jest.clearAllMocks();
  });

  const expectNothingWritten = () => {
    expect(count(db, 'entry')).toBe(0);
    expect(count(db, 'fin_entry')).toBe(0);
    expect(lastWalletId()).toBeNull();
  };

  it('happy expense: one entry and its fin_entry, dated today, and the last wallet remembered', () => {
    const result = logEntry({ amount: 25000, walletId: cashId, categoryId: categories.food });
    expect(result).toEqual({
      ok: true,
      value: {
        id: expect.any(String),
        amount: 25000,
        kind: 'expense',
        occurredOn: TODAY,
        walletId: cashId,
        categoryId: categories.food,
        note: null,
      },
    });
    const finance = rows(db, 'tracker')[0];
    expect(rows(db, 'entry')).toEqual([
      expect.objectContaining({
        id: result.ok && result.value.id,
        tracker_id: finance.id,
        occurred_on: TODAY,
        value: 25000,
        kind: 'expense',
        subject_key: categories.food,
        note: null,
        deleted_at: null,
      }),
    ]);
    expect(rows(db, 'entry')[0].id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/);
    expect(rows(db, 'fin_entry')).toEqual([
      expect.objectContaining({ entry_id: rows(db, 'entry')[0].id, wallet_id: cashId, category_id: categories.food }),
    ]);
    expect(lastWalletId()).toBe(cashId);
  });

  it('income: kind comes from the category', () => {
    const result = logEntry({ amount: 5_000_000, walletId: cashId, categoryId: categories.salary });
    expect(result.ok && result.value.kind).toBe('income');
    expect(rows(db, 'entry')).toEqual([
      expect.objectContaining({ value: 5_000_000, kind: 'income', subject_key: categories.salary }),
    ]);
  });

  it('no category on the income side: filed under the income fallback', () => {
    const result = logEntry({ amount: 70000, walletId: cashId, categoryId: null, kind: 'income' });
    expect(result.ok && result.value).toMatchObject({ kind: 'income', categoryId: categories.other_income });
    expect(rows(db, 'entry')).toEqual([
      expect.objectContaining({ kind: 'income', subject_key: categories.other_income }),
    ]);
  });

  it('kind is ignored when a category is given: the category decides', () => {
    const result = logEntry({ amount: 1000, walletId: cashId, categoryId: categories.food, kind: 'income' });
    expect(result.ok && result.value).toMatchObject({ kind: 'expense', categoryId: categories.food });
  });

  it.each([undefined, null])('no category (%p): filed under other, as an expense', (categoryId) => {
    const result = logEntry({ amount: 30000, walletId: cashId, categoryId });
    expect(result.ok && result.value).toMatchObject({ kind: 'expense', categoryId: categories.other });
    expect(rows(db, 'entry')).toEqual([expect.objectContaining({ kind: 'expense', subject_key: categories.other })]);
    expect(rows(db, 'fin_entry')).toEqual([expect.objectContaining({ category_id: categories.other })]);
  });

  it('accepts the largest amount, a past date inside the wallet range, and a trimmed note', () => {
    const result = logEntry({
      amount: MAX_AMOUNT_MINOR,
      walletId: cashId,
      categoryId: categories.bills,
      occurredOn: START,
      note: '  điện  ',
    });
    expect(result.ok).toBe(true);
    expect(rows(db, 'entry')).toEqual([
      expect.objectContaining({ value: MAX_AMOUNT_MINOR, occurred_on: START, note: 'điện' }),
    ]);
  });

  it('a blank note is stored as none; a 100-character note fits', () => {
    expect(logEntry({ amount: 1, walletId: cashId, note: '   ' }).ok).toBe(true);
    expect(logEntry({ amount: 1, walletId: cashId, note: 'a'.repeat(100) }).ok).toBe(true);
    expect(rows(db, 'entry').map((e) => e.note)).toEqual([null, 'a'.repeat(100)]);
  });

  it.each([
    ['empty / zero', 0],
    ['negative', -25000],
    ['over the limit', MAX_AMOUNT_MINOR + 1],
    ['non-integer', 12.5],
    ['not a number', Number.NaN],
  ])('rejects an amount that is %s with finance.amountInvalid, writing nothing', (_name, amount) => {
    expect(logEntry({ amount, walletId: cashId, categoryId: categories.food })).toEqual({
      ok: false,
      code: 'finance.amountInvalid',
    });
    expectNothingWritten();
  });

  it('rejects a future date', () => {
    expect(logEntry({ amount: 1000, walletId: cashId, occurredOn: '2026-12-07' })).toEqual({
      ok: false,
      code: 'finance.dateInFuture',
    });
    expectNothingWritten();
  });

  it('rejects a malformed date', () => {
    expect(logEntry({ amount: 1000, walletId: cashId, occurredOn: '2026-13-01' })).toEqual({
      ok: false,
      code: 'finance.dateInvalid',
    });
    expectNothingWritten();
  });

  it('accepts a day before the wallet start date: backfill is forgiving (AD-6)', () => {
    const result = logEntry({ amount: 1000, walletId: cashId, occurredOn: '2026-11-30' });
    expect(result.ok).toBe(true);
    const row = db.$client.prepare('SELECT occurred_on FROM entry').get() as { occurred_on: string };
    expect(row.occurred_on).toBe('2026-11-30');
  });

  it('rejects an archived wallet', () => {
    db.$client.prepare('UPDATE fin_wallet SET archived_at = ? WHERE id = ?').run('2026-12-05T00:00:00.000Z', cashId);
    expect(logEntry({ amount: 1000, walletId: cashId })).toEqual({ ok: false, code: 'finance.walletArchived' });
    expectNothingWritten();
  });

  it.each([
    ['an unknown id', (id: string) => `${id}-nope`],
    ['a tombstoned wallet', (id: string) => id],
  ])('rejects %s with finance.walletNotFound', (name, walletId) => {
    if (name.includes('tombstoned'))
      db.$client.prepare('UPDATE fin_wallet SET deleted_at = ? WHERE id = ?').run('2026-12-05T00:00:00.000Z', cashId);
    expect(logEntry({ amount: 1000, walletId: walletId(cashId), categoryId: categories.food })).toEqual({
      ok: false,
      code: 'finance.walletNotFound',
    });
    expectNothingWritten();
  });

  it.each(['unknown', 'deleted', 'archived', 'empty'])(
    'rejects a %s category with finance.categoryNotFound',
    (state) => {
      let categoryId = categories.food;
      if (state === 'unknown') categoryId = 'no-such-category';
      if (state === 'empty') categoryId = '';
      if (state === 'deleted')
        db.$client
          .prepare('UPDATE fin_category SET deleted_at = ? WHERE id = ?')
          .run('2026-12-05T00:00:00.000Z', categoryId);
      if (state === 'archived')
        db.$client
          .prepare('UPDATE fin_category SET archived_at = ? WHERE id = ?')
          .run('2026-12-05T00:00:00.000Z', categoryId);
      expect(logEntry({ amount: 1000, walletId: cashId, categoryId })).toEqual({
        ok: false,
        code: 'finance.categoryNotFound',
      });
      expectNothingWritten();
    },
  );

  it('rejects a 101-character note', () => {
    expect(logEntry({ amount: 1000, walletId: cashId, note: 'a'.repeat(101) })).toEqual({
      ok: false,
      code: 'finance.noteTooLong',
    });
    expectNothingWritten();
  });

  it('write fault: fin_entry throws after the entry insert, so neither row persists; retry works', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    insertFinEntry.mockImplementationOnce((tx, values) => {
      realInsertFinEntry(tx, values);
      // Inside the transaction both rows exist; the throw must take both away.
      expect(count(db, 'entry')).toBe(1);
      expect(count(db, 'fin_entry')).toBe(1);
      throw new Error('disk full');
    });
    expect(logEntry({ amount: 25000, walletId: cashId, categoryId: categories.food })).toEqual({
      ok: false,
      code: 'finance.saveFailed',
    });
    expectNothingWritten();

    expect(logEntry({ amount: 25000, walletId: cashId, categoryId: categories.food }).ok).toBe(true);
    expect(count(db, 'entry')).toBe(1);
    expect(count(db, 'fin_entry')).toBe(1);
    consoleError.mockRestore();
  });

  it('a missing finance tracker is a save failure, not a crash', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    db.$client.pragma('foreign_keys = OFF');
    db.$client.prepare('DELETE FROM tracker').run();
    expect(logEntry({ amount: 1000, walletId: cashId })).toEqual({ ok: false, code: 'finance.saveFailed' });
    expectNothingWritten();
    consoleError.mockRestore();
  });

  it('remembers the wallet of the latest entry in finance.lastWalletId; the settings port cannot write it', () => {
    const bank = runInTransaction((tx) =>
      insertWallet(tx, { key: null, name: 'Bank', type: 'bank', openingBalance: 0, startDate: START }),
    );
    expect(logEntry({ amount: 1000, walletId: bank.id }).ok).toBe(true);
    expect(lastWalletId()).toBe(bank.id);
    expect(logEntry({ amount: 1000, walletId: cashId }).ok).toBe(true);
    expect(lastWalletId()).toBe(cashId);
    expect(setSetting('finance.lastWalletId', bank.id)).toEqual({ ok: false, code: 'core.settingReadOnly' });
    expect(lastWalletId()).toBe(cashId);
    // A rejected entry leaves it alone.
    expect(logEntry({ amount: 0, walletId: bank.id }).ok).toBe(false);
    expect(lastWalletId()).toBe(cashId);
  });

  it('defaults the date to today, read at call time', () => {
    setClock(() => new Date(2026, 11, 7, 0, 1));
    expect(logEntry({ amount: 1000, walletId: cashId }).ok).toBe(true);
    expect(rows(db, 'entry')).toEqual([expect.objectContaining({ occurred_on: '2026-12-07' })]);
  });

  it('the database enforces fin_entry foreign keys', () => {
    expect(() =>
      db.$client
        .prepare(
          `INSERT INTO fin_entry (entry_id, wallet_id, category_id, created_at, updated_at) VALUES ('nope', ?, ?, 'x', 'x')`,
        )
        .run(cashId, categories.food),
    ).toThrow(/FOREIGN KEY/);
  });
});
