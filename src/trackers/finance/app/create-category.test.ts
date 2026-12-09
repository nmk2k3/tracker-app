// createCategory on the real migrations (CAP-6; AD-10, AD-16): it commits at once with no
// key and a fixed kind, rejects an empty, long or taken name (per kind, ignoring case, in
// both languages), and a database fault returns `finance.saveFailed` without writing.
import { setDatabase } from '../../../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../../../platform/db/node';
import { initI18n } from '../../../platform/i18n';
import { FINANCE_ERRORS } from '../domain/error-codes';
import { createCategory } from './create-category';
import { seedFinance } from './ensure-seeded';

jest.mock('../infra/category-repository', () => {
  const actual = jest.requireActual('../infra/category-repository');
  return { ...actual, insertCategory: jest.fn(actual.insertCategory) };
});
const { insertCategory } = jest.requireMock('../infra/category-repository') as { insertCategory: jest.Mock };

type Row = Record<string, unknown>;

describe('createCategory', () => {
  let db: NodeDatabase;
  const rows = () => db.$client.prepare('SELECT * FROM fin_category WHERE key IS NULL ORDER BY rowid').all() as Row[];

  beforeEach(() => {
    initI18n('vi');
    db = createTestDatabase();
    seedFinance();
  });

  afterEach(() => {
    db.$client.close();
    setDatabase(null);
    jest.clearAllMocks();
  });

  it('inserts a user category with no key, the normalised name, its kind and icon', () => {
    const result = createCategory({ label: '  Học   phí ', kind: 'expense', icon: 'graduation-cap' });
    expect(result).toEqual({
      ok: true,
      value: { id: expect.any(String), label: 'Học phí', kind: 'expense', icon: 'graduation-cap' },
    });
    expect(rows()).toEqual([
      expect.objectContaining({
        key: null,
        label: 'Học phí',
        kind: 'expense',
        icon: 'graduation-cap',
        archived_at: null,
      }),
    ]);
  });

  it.each([
    ['   ', FINANCE_ERRORS.categoryNameRequired],
    ['x'.repeat(31), FINANCE_ERRORS.categoryNameTooLong],
  ])('rejects the name %j with %s and writes nothing', (label, code) => {
    expect(createCategory({ label, kind: 'expense', icon: 'tag' })).toEqual({ ok: false, code });
    expect(rows()).toEqual([]);
  });

  it('rejects an icon outside the editor grid', () => {
    expect(createCategory({ label: 'Cà phê', kind: 'expense', icon: 'skull' as never })).toEqual({
      ok: false,
      code: FINANCE_ERRORS.categoryIconInvalid,
    });
  });

  it('rejects a seeded name of the same kind in either language, ignoring case', () => {
    for (const label of ['ăn uống', 'FOOD', 'Khác']) {
      expect(createCategory({ label, kind: 'expense', icon: 'tag' })).toEqual({
        ok: false,
        code: FINANCE_ERRORS.categoryNameTaken,
      });
    }
    expect(rows()).toEqual([]);
  });

  it('allows the same name on the other side, and rejects a repeat of a user name', () => {
    expect(createCategory({ label: 'Ăn uống', kind: 'income', icon: 'tag' }).ok).toBe(true);
    expect(createCategory({ label: 'Thưởng', kind: 'income', icon: 'gift' }).ok).toBe(true);
    expect(createCategory({ label: 'thưởng', kind: 'income', icon: 'gift' })).toEqual({
      ok: false,
      code: FINANCE_ERRORS.categoryNameTaken,
    });
    expect(rows().map((row) => row.label)).toEqual(['Ăn uống', 'Thưởng']);
  });

  it('frees an archived name', () => {
    expect(createCategory({ label: 'Gym', kind: 'expense', icon: 'barbell' }).ok).toBe(true);
    db.$client.prepare(`UPDATE fin_category SET archived_at = 'x' WHERE label = 'Gym'`).run();
    expect(createCategory({ label: 'gym', kind: 'expense', icon: 'barbell' }).ok).toBe(true);
  });

  it('returns finance.saveFailed on a database fault and writes nothing', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    insertCategory.mockImplementationOnce(() => {
      throw new Error('disk I/O error');
    });
    expect(createCategory({ label: 'Cà phê', kind: 'expense', icon: 'coffee' })).toEqual({
      ok: false,
      code: FINANCE_ERRORS.saveFailed,
    });
    expect(rows()).toEqual([]);
    consoleError.mockRestore();
  });
});
