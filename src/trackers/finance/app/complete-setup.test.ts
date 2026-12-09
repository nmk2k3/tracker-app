// completeSetup on the real migrations (AD-18, TEA P1-004, P2-001): one transaction,
// nothing persisted on failure, rejected once done.
import { getSetting, setSetting } from '../../../core/app/setting-commands';
import { setClock } from '../../../core/domain/calendar';
import { setDatabase } from '../../../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../../../platform/db/node';
import { MAX_MINOR_UNITS } from '../../../platform/format';
import { MAX_AMOUNT_MINOR } from '../domain/money';
import { seedFinance } from './ensure-seeded';
import { completeSetup } from './complete-setup';

// Fault injection: the real repository unless a test says otherwise.
jest.mock('../infra/wallet-repository', () => {
  const actual = jest.requireActual('../infra/wallet-repository');
  return { ...actual, insertWallet: jest.fn(actual.insertWallet) };
});
const { insertWallet } = jest.requireMock('../infra/wallet-repository') as { insertWallet: jest.Mock };
const realInsertWallet = jest.requireActual('../infra/wallet-repository').insertWallet;

type SettingRow = { key: string; value: string };
const settings = (db: NodeDatabase) =>
  Object.fromEntries(
    (db.$client.prepare('SELECT key, value FROM setting').all() as SettingRow[]).map((r) => [r.key, r.value]),
  );
const wallets = (db: NodeDatabase) => db.$client.prepare('SELECT * FROM fin_wallet').all() as Record<string, unknown>[];

const TODAY = '2026-12-03';
const input = { language: 'vi', currency: 'VND', cashOpeningBalance: 1500000, cashStartDate: TODAY };

describe('completeSetup', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = createTestDatabase();
    seedFinance();
    setClock(() => new Date(2026, 11, 3, 9, 30));
  });

  afterEach(() => {
    setClock(null);
    db.$client.close();
    setDatabase(null);
    jest.clearAllMocks();
  });

  it('Done: writes the five values in one transaction', () => {
    const result = completeSetup(input);
    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({
        key: 'cash',
        name: null,
        type: 'cash',
        openingBalance: 1500000,
        startDate: TODAY,
        archivedAt: null,
        deletedAt: null,
      }),
    });
    expect(wallets(db)).toEqual([
      expect.objectContaining({
        key: 'cash',
        type: 'cash',
        opening_balance: 1500000,
        start_date: TODAY,
        deleted_at: null,
      }),
    ]);
    const stored = settings(db);
    expect(Object.keys(stored).sort()).toEqual([
      'core.currency',
      'core.installedOn',
      'core.language',
      'core.setupDoneAt',
    ]);
    expect(stored['core.language']).toBe('vi');
    expect(JSON.parse(stored['core.currency'])).toEqual({ code: 'VND', exponent: 0 });
    expect(stored['core.installedOn']).toBe(TODAY);
    expect(stored['core.setupDoneAt']).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it('Skip: same, with opening balance 0', () => {
    const result = completeSetup({ ...input, language: 'en', currency: 'USD', cashOpeningBalance: 0 });
    expect(result.ok).toBe(true);
    expect(wallets(db)).toEqual([expect.objectContaining({ key: 'cash', opening_balance: 0 })]);
    expect(JSON.parse(settings(db)['core.currency'])).toEqual({ code: 'USD', exponent: 2 });
    expect(settings(db)['core.language']).toBe('en');
  });

  it('a fault after the wallet insert persists nothing, returns a code, and retry works', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    insertWallet.mockImplementationOnce((tx, wallet) => {
      realInsertWallet(tx, wallet);
      expect(db.$client.prepare('SELECT count(*) AS n FROM fin_wallet').get()).toEqual({ n: 1 });
      throw new Error('disk full');
    });
    expect(completeSetup(input)).toEqual({ ok: false, code: 'finance.setupFailed' });
    expect(wallets(db)).toEqual([]);
    expect(settings(db)).toEqual({});

    expect(completeSetup(input).ok).toBe(true);
    expect(wallets(db)).toHaveLength(1);
    consoleError.mockRestore();
  });

  it('defaults the start date to today, read once with core.installedOn', () => {
    const { cashStartDate: _omitted, ...rest } = input;
    expect(completeSetup(rest).ok).toBe(true);
    expect(wallets(db)).toEqual([expect.objectContaining({ start_date: TODAY })]);
    expect(settings(db)['core.installedOn']).toBe(TODAY);
  });

  it('MAX_AMOUNT_MINOR is the numpad limit from platform/format', () => {
    expect(MAX_AMOUNT_MINOR).toBe(MAX_MINOR_UNITS);
  });

  it('twice: rejected with core.setupAlreadyDone, writing nothing', () => {
    expect(completeSetup(input).ok).toBe(true);
    const before = { settings: settings(db), wallets: wallets(db) };
    expect(completeSetup({ ...input, currency: 'USD', cashOpeningBalance: 5 })).toEqual({
      ok: false,
      code: 'core.setupAlreadyDone',
    });
    expect({ settings: settings(db), wallets: wallets(db) }).toEqual(before);
  });

  it.each([
    [{ language: 'fr' }, 'finance.languageUnknown'],
    [{ currency: 'EUR' }, 'finance.currencyUnknown'],
    [{ cashOpeningBalance: -1 }, 'finance.openingBalanceInvalid'],
    [{ cashStartDate: '2026-12-04' }, 'finance.startDateInFuture'],
    [{ cashStartDate: 'today' }, 'finance.startDateInvalid'],
  ])('rejects %o without writing', (patch, code) => {
    expect(completeSetup({ ...input, ...patch })).toEqual({ ok: false, code });
    expect(wallets(db)).toEqual([]);
    expect(settings(db)).toEqual({});
  });

  it('locks the currency: the settings port rejects core.currency before and after setup', () => {
    expect(setSetting('core.currency', '{"code":"USD","exponent":2}')).toEqual({
      ok: false,
      code: 'core.settingReadOnly',
    });
    expect(settings(db)).toEqual({});
    completeSetup(input);
    expect(setSetting('core.currency', '{"code":"USD","exponent":2}')).toEqual({
      ok: false,
      code: 'core.settingReadOnly',
    });
    expect(JSON.parse((getSetting('core.currency') as { value: string }).value)).toEqual({ code: 'VND', exponent: 0 });
  });

  it('the database rejects a negative opening balance and an unknown type', () => {
    const insert = (balance: number, type: string) =>
      db.$client
        .prepare(
          `INSERT INTO fin_wallet (id, type, opening_balance, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, 'x', 'x')`,
        )
        .run(`${balance}${type}`, type, balance, TODAY);
    expect(() => insert(-1, 'cash')).toThrow(/CHECK constraint/);
    expect(() => insert(0, 'credit')).toThrow(/CHECK constraint/);
    expect(() => insert(0, 'bank')).not.toThrow();
  });
});
