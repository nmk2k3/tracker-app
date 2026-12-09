// Category rules and chip order (AD-10, AD-18, UX-DR13).
import en from '../../../../locales/en.json';
import vi from '../../../../locales/vi.json';
import {
  CATEGORY_ICONS,
  CATEGORY_NAME_MAX_CHARS,
  categoryLabelKey,
  DEFAULT_CATEGORIES,
  DEFAULT_NEW_CATEGORY_ICON,
  isCategoryActive,
  isCategoryIcon,
  isCategoryKind,
  normalizeCategoryName,
  OTHER_CATEGORY_KEY,
  OTHER_INCOME_CATEGORY_KEY,
  otherCategoryKey,
  isOtherCategoryKey,
  orderCategories,
  validateNewCategory,
  type Category,
} from './category';
import { FINANCE_ERRORS } from './error-codes';

const category = (id: string, patch: Partial<Category> = {}): Category => ({
  id,
  key: id,
  label: null,
  kind: 'expense',
  icon: 'tag',
  archivedAt: null,
  deletedAt: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...patch,
});

const seeded = DEFAULT_CATEGORIES.map((d) => category(`id-${d.key}`, { key: d.key, kind: d.kind }));
const keys = (list: Category[]) => list.map((c) => c.key ?? c.label);

describe('default categories', () => {
  it('seeds the eight defaults with their kinds; each side has its own fallback', () => {
    expect(DEFAULT_CATEGORIES.map((c) => [c.key, c.kind])).toEqual([
      ['food', 'expense'],
      ['transport', 'expense'],
      ['shopping', 'expense'],
      ['bills', 'expense'],
      ['entertainment', 'expense'],
      ['salary', 'income'],
      ['other', 'expense'],
      ['other_income', 'income'],
    ]);
    expect(OTHER_CATEGORY_KEY).toBe('other');
    expect(OTHER_INCOME_CATEGORY_KEY).toBe('other_income');
    // Each side's glyphs are distinct; the two fallbacks share "…" on purpose.
    for (const kind of ['income', 'expense'] as const) {
      const icons = DEFAULT_CATEGORIES.filter((c) => c.kind === kind).map((c) => c.icon);
      expect(new Set(icons).size).toBe(icons.length);
    }
  });

  it('names the fallback of each side', () => {
    expect(otherCategoryKey('expense')).toBe('other');
    expect(otherCategoryKey('income')).toBe('other_income');
    expect([OTHER_CATEGORY_KEY, OTHER_INCOME_CATEGORY_KEY, 'salary', null].map(isOtherCategoryKey)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it('every default has a label in both locales', () => {
    expect(vi.finance.category).toEqual({
      food: 'Ăn uống',
      transport: 'Đi lại',
      shopping: 'Mua sắm',
      bills: 'Hóa đơn',
      entertainment: 'Giải trí',
      salary: 'Lương / Thu nhập',
      other: 'Khác',
      other_income: 'Khác',
    });
    for (const { key } of DEFAULT_CATEGORIES) {
      expect(typeof (en.finance.category as Record<string, string>)[key]).toBe('string');
    }
  });

  it('kinds', () => {
    expect(isCategoryKind('income')).toBe(true);
    expect(isCategoryKind('expense')).toBe(true);
    expect(isCategoryKind('transfer')).toBe(false);
    expect(isCategoryKind(null)).toBe(false);
  });

  it('labels a seeded category from i18n unless renamed', () => {
    expect(categoryLabelKey({ key: 'food', label: null })).toBe('finance.category.food');
    expect(categoryLabelKey({ key: 'food', label: 'Cơm' })).toBeNull();
    expect(categoryLabelKey({ key: null, label: 'Cà phê' })).toBeNull();
  });

  it('is active unless archived or deleted', () => {
    expect(isCategoryActive(category('a'))).toBe(true);
    expect(isCategoryActive(category('a', { archivedAt: 'x' }))).toBe(false);
    expect(isCategoryActive(category('a', { deletedAt: 'x' }))).toBe(false);
  });
});

describe('orderCategories', () => {
  it('with no usage: expense in seed order, then income, other last', () => {
    expect(keys(orderCategories([...seeded].reverse(), {}))).toEqual([
      'food',
      'transport',
      'shopping',
      'bills',
      'entertainment',
      'salary',
      'other',
      'other_income',
    ]);
  });

  it('orders by usage within each kind; income stays after expense; other stays last', () => {
    const usage = { 'id-bills': 5, 'id-transport': 2, 'id-salary': 50, 'id-other': 99, 'id-food': 2 };
    expect(keys(orderCategories(seeded, usage))).toEqual([
      'bills',
      'food',
      'transport',
      'shopping',
      'entertainment',
      'salary',
      'other',
      'other_income',
    ]);
  });

  it('puts user categories after the defaults on a tie, oldest first, and hides archived and deleted ones', () => {
    const coffee = category('c1', { key: null, label: 'Cà phê', createdAt: '2026-12-03T00:00:00.000Z' });
    const books = category('c2', { key: null, label: 'Sách', createdAt: '2026-12-02T00:00:00.000Z' });
    const bonus = category('c3', { key: null, label: 'Thưởng', kind: 'income' });
    const gone = category('c4', { key: null, label: 'Cũ', deletedAt: 'x' });
    const shelved = category('c5', { key: null, label: 'Cất', archivedAt: 'x' });
    const list = orderCategories([coffee, books, bonus, gone, shelved, ...seeded], { c1: 3 });
    expect(keys(list)).toEqual([
      'Cà phê',
      'food',
      'transport',
      'shopping',
      'bills',
      'entertainment',
      'Sách',
      'salary',
      'Thưởng',
      'other',
      'other_income',
    ]);
  });

  it('breaks a full tie by id', () => {
    const a = category('a', { key: null, label: 'A' });
    const b = category('b', { key: null, label: 'B' });
    expect(keys(orderCategories([b, a], {}))).toEqual(['A', 'B']);
    expect(keys(orderCategories([a, b], {}))).toEqual(['A', 'B']);
  });

  it('does not mutate its input', () => {
    const input = [...seeded].reverse();
    const copy = [...input];
    orderCategories(input, {});
    expect(input).toEqual(copy);
  });
});

describe('new category rules', () => {
  it('normalises a name: NFC, trimmed, inner spaces collapsed; non-strings pass through', () => {
    expect(normalizeCategoryName('  Cà  phê ')).toBe('Cà phê');
    expect(normalizeCategoryName(7)).toBe(7);
  });

  it('checks name, length, kind, icon, then uniqueness, in that order', () => {
    expect(validateNewCategory({ label: null, kind: 'x', icon: 'x' }, [])).toBe(FINANCE_ERRORS.categoryNameRequired);
    expect(validateNewCategory({ label: ' ', kind: 'expense', icon: 'tag' }, [])).toBe(
      FINANCE_ERRORS.categoryNameRequired,
    );
    expect(validateNewCategory({ label: 'x'.repeat(CATEGORY_NAME_MAX_CHARS + 1), kind: 'x', icon: 'x' }, [])).toBe(
      FINANCE_ERRORS.categoryNameTooLong,
    );
    expect(
      validateNewCategory({ label: 'x'.repeat(CATEGORY_NAME_MAX_CHARS), kind: 'expense', icon: 'tag' }, []),
    ).toBeNull();
    expect(validateNewCategory({ label: 'Gym', kind: 'gift', icon: 'x' }, [])).toBe(FINANCE_ERRORS.categoryKindInvalid);
    expect(validateNewCategory({ label: 'Gym', kind: 'expense', icon: 'skull' }, ['gym'])).toBe(
      FINANCE_ERRORS.categoryIconInvalid,
    );
    expect(validateNewCategory({ label: 'GYM ', kind: 'expense', icon: 'barbell' }, ['gym'])).toBe(
      FINANCE_ERRORS.categoryNameTaken,
    );
    expect(validateNewCategory({ label: 'Gym', kind: 'expense', icon: 'barbell' }, ['Yoga'])).toBeNull();
  });

  it('offers every default glyph in the grid, and preselects one of its own', () => {
    for (const category of DEFAULT_CATEGORIES) expect(isCategoryIcon(category.icon)).toBe(true);
    expect(isCategoryIcon(DEFAULT_NEW_CATEGORY_ICON)).toBe(true);
    expect(new Set(CATEGORY_ICONS).size).toBe(CATEGORY_ICONS.length);
  });
});
