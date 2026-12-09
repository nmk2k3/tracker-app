// Category repository (AD-16, AD-17): takes `tx`; every read excludes tombstoned categories.
import { and, asc, eq, isNull } from 'drizzle-orm';

import { newId, nowIso, type Transaction } from '../../../platform/db';
import type { Category, CategoryKind } from '../domain/category';
import { finCategory } from './schema';

export type NewCategory = {
  key: string | null;
  label: string | null;
  kind: CategoryKind;
  icon: string;
};

export function insertCategory(tx: Transaction, category: NewCategory): Category {
  const now = nowIso();
  return tx
    .insert(finCategory)
    .values({ id: newId(), ...category, createdAt: now, updatedAt: now })
    .returning()
    .get();
}

/** A live category by its stable key; null when absent or tombstoned. */
export function findCategoryByKey(tx: Transaction, key: string): Category | null {
  return (
    tx
      .select()
      .from(finCategory)
      .where(and(eq(finCategory.key, key), isNull(finCategory.deletedAt)))
      .get() ?? null
  );
}

/** A live category by id (archived ones included); null when absent or tombstoned. */
export function findCategoryById(tx: Transaction, id: string): Category | null {
  return (
    tx
      .select()
      .from(finCategory)
      .where(and(eq(finCategory.id, id), isNull(finCategory.deletedAt)))
      .get() ?? null
  );
}

/** Every live category, archived ones included, oldest first. */
export function listCategories(tx: Transaction): Category[] {
  return tx
    .select()
    .from(finCategory)
    .where(isNull(finCategory.deletedAt))
    .orderBy(asc(finCategory.createdAt), asc(finCategory.id))
    .all();
}
