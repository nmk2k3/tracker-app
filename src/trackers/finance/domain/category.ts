// Categories (AD-10, AD-18). Pure: kinds, the seeded defaults, the chip order and the
// rules for a category the user creates.
// A seeded category has a stable `key` and no `label`; its label comes from i18n
// `finance.category.<key>` unless the user renames it, in which case `label` wins.

import { FINANCE_ERRORS } from './error-codes';

export const CATEGORY_KINDS = ['income', 'expense'] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];

/** The expense fallback: `logEntry` files an expense with no category here (AD-10). */
export const OTHER_CATEGORY_KEY = 'other';

/** The income fallback: `logEntry` files an income with no category here (AD-10). */
export const OTHER_INCOME_CATEGORY_KEY = 'other_income';

/** The seeded fallback category key of a side. */
export function otherCategoryKey(kind: CategoryKind): string {
  return kind === 'income' ? OTHER_INCOME_CATEGORY_KEY : OTHER_CATEGORY_KEY;
}

/** True for either side's fallback category. */
export function isOtherCategoryKey(key: string | null): boolean {
  return key === OTHER_CATEGORY_KEY || key === OTHER_INCOME_CATEGORY_KEY;
}

export type DefaultCategory = {
  key: string;
  kind: CategoryKind;
  /** A Phosphor regular glyph name, drawn in ink by the UI. */
  icon: string;
};

/** Seeded by `ensureSeeded`, upserted by key, in this order (the tie-break of the chip order). */
export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  { key: 'food', kind: 'expense', icon: 'fork-knife' },
  { key: 'transport', kind: 'expense', icon: 'bus' },
  { key: 'shopping', kind: 'expense', icon: 'shopping-bag' },
  { key: 'bills', kind: 'expense', icon: 'receipt' },
  { key: 'entertainment', kind: 'expense', icon: 'popcorn' },
  { key: 'salary', kind: 'income', icon: 'briefcase' },
  { key: OTHER_CATEGORY_KEY, kind: 'expense', icon: 'dots-three' },
  { key: OTHER_INCOME_CATEGORY_KEY, kind: 'income', icon: 'dots-three' },
];

export type Category = {
  id: string;
  key: string | null;
  label: string | null;
  kind: CategoryKind;
  icon: string;
  archivedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export function isCategoryKind(value: unknown): value is CategoryKind {
  return typeof value === 'string' && (CATEGORY_KINDS as readonly string[]).includes(value);
}

/** The i18n key of a category's label: a user's own label wins over a seeded key. */
export function categoryLabelKey(category: Pick<Category, 'key' | 'label'>): string | null {
  return category.label === null && category.key !== null ? `finance.category.${category.key}` : null;
}

/** Neither archived nor deleted: offered in the chip grid and accepted by `logEntry`. */
export function isCategoryActive(category: Pick<Category, 'archivedAt' | 'deletedAt'>): boolean {
  return category.archivedAt === null && category.deletedAt === null;
}

const seedRank = (key: string | null) => {
  const index = DEFAULT_CATEGORIES.findIndex((category) => category.key === key);
  return index === -1 ? DEFAULT_CATEGORIES.length : index;
};

/**
 * The chip-grid order (UX-DR13): active categories only; expense before income; within a
 * kind the most used first, then the seed order, then the oldest; the fallbacks always last.
 * `usage` maps a category id to its number of live entries (absent means 0).
 */
export function orderCategories<T extends Pick<Category, 'id' | 'key' | 'kind' | 'createdAt' | 'archivedAt' | 'deletedAt'>>(
  categories: readonly T[],
  usage: Readonly<Record<string, number>>,
): T[] {
  const rank = (category: T) => [
    isOtherCategoryKey(category.key) ? 1 : 0,
    category.kind === 'expense' ? 0 : 1,
    -(usage[category.id] ?? 0),
    seedRank(category.key),
  ];
  return categories
    .filter(isCategoryActive)
    .map((category) => ({ category, rank: rank(category) }))
    .sort((a, b) => {
      for (let i = 0; i < a.rank.length; i += 1) {
        if (a.rank[i] !== b.rank[i]) return a.rank[i] - b.rank[i];
      }
      if (a.category.createdAt !== b.category.createdAt) return a.category.createdAt < b.category.createdAt ? -1 : 1;
      return a.category.id < b.category.id ? -1 : a.category.id > b.category.id ? 1 : 0;
    })
    .map(({ category }) => category);
}

/** The glyphs a new category can take (UX-DR24), in the editor's grid order. */
export const CATEGORY_ICONS = [
  'fork-knife',
  'coffee',
  'shopping-bag',
  't-shirt',
  'storefront',
  'bus',
  'car',
  'gas-pump',
  'airplane',
  'house',
  'receipt',
  'device-mobile',
  'popcorn',
  'game-controller',
  'music-notes',
  'heart',
  'first-aid-kit',
  'barbell',
  'graduation-cap',
  'book-open',
  'baby',
  'paw-print',
  'gift',
  'briefcase',
  'hand-coins',
  'coins',
  'piggy-bank',
  'trend-up',
  'tag',
  'dots-three',
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

/** Preselected in the editor, so a name alone is enough to create a category. */
export const DEFAULT_NEW_CATEGORY_ICON: CategoryIcon = 'tag';

/** The longest category name, in characters: it has to fit on a chip. */
export const CATEGORY_NAME_MAX_CHARS = 30;

export function isCategoryIcon(value: unknown): value is CategoryIcon {
  return typeof value === 'string' && (CATEGORY_ICONS as readonly string[]).includes(value);
}

/** A trimmed name with inner runs of spaces collapsed, in NFC. Non-strings pass through. */
export function normalizeCategoryName(name: unknown): unknown {
  if (typeof name !== 'string') return name;
  return name.normalize('NFC').trim().replace(/\s+/g, ' ');
}

/** What two names are compared by: case-insensitive, after normalising. */
function nameKey(name: string): string {
  return (normalizeCategoryName(name) as string).toLowerCase();
}

export type NewCategoryInput = { label: unknown; kind: unknown; icon: unknown };

/**
 * The first error code for a new category, or null when it is valid. `takenNames` are the
 * names of the active categories of the same kind, in every language the app ships (a
 * seeded one counts as "Ăn uống" and "Food"), so a name is unique per kind, ignoring case,
 * whichever language the user switches to later (AD-10).
 */
export function validateNewCategory(input: NewCategoryInput, takenNames: readonly string[]): string | null {
  const label = normalizeCategoryName(input.label);
  if (typeof label !== 'string' || label === '') return FINANCE_ERRORS.categoryNameRequired;
  if ([...label].length > CATEGORY_NAME_MAX_CHARS) return FINANCE_ERRORS.categoryNameTooLong;
  if (!isCategoryKind(input.kind)) return FINANCE_ERRORS.categoryKindInvalid;
  if (!isCategoryIcon(input.icon)) return FINANCE_ERRORS.categoryIconInvalid;
  const key = nameKey(label);
  if (takenNames.some((taken) => nameKey(taken) === key)) return FINANCE_ERRORS.categoryNameTaken;
  return null;
}
