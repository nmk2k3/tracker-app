// Categories (AD-10, AD-18). Pure: kinds, the seeded defaults and the chip order.
// A seeded category has a stable `key` and no `label`; its label comes from i18n
// `finance.category.<key>` unless the user renames it, in which case `label` wins.

export const CATEGORY_KINDS = ['income', 'expense'] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];

/** The fallback category: `logEntry` files an entry with no category here (AD-10). */
export const OTHER_CATEGORY_KEY = 'other';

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
 * kind the most used first, then the seed order, then the oldest; `other` always last.
 * `usage` maps a category id to its number of live entries (absent means 0).
 */
export function orderCategories<T extends Pick<Category, 'id' | 'key' | 'kind' | 'createdAt' | 'archivedAt' | 'deletedAt'>>(
  categories: readonly T[],
  usage: Readonly<Record<string, number>>,
): T[] {
  const rank = (category: T) => [
    category.key === OTHER_CATEGORY_KEY ? 1 : 0,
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
