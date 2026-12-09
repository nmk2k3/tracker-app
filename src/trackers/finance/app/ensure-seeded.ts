// Finance seeding (AD-15, AD-18): after startup the finance tracker exists exactly once
// and every default category exists by its stable key. Never creates wallets; migrations
// carry no data, so this is the only place defaults are written.
import { upsertModuleTracker } from '../../../core/app/module-tracker';
import type { Tracker } from '../../../core/domain/tracker';
import { runInTransaction, type Transaction } from '../../../platform/db';
import { DEFAULT_CATEGORIES } from '../domain/category';
import { FINANCE_MODULE_KEY } from '../domain/module';
import { findCategoryByKey, insertCategory } from '../infra/category-repository';

export { FINANCE_MODULE_KEY };

/** Idempotent: upserts the finance tracker by `module_key`. Takes `tx` (AD-16). */
export function upsertFinanceTracker(tx: Transaction): Tracker {
  return upsertModuleTracker(tx, {
    moduleKey: FINANCE_MODULE_KEY,
    primitive: 'amount',
    // The UI resolves the label from i18n by module_key.
    name: FINANCE_MODULE_KEY,
    privacy: 'private',
    privacyLocked: true,
  });
}

/**
 * Idempotent: inserts each default category whose key has no live row. An existing one is
 * left as it is (the user may have renamed it; its kind never changes, AD-10).
 */
export function upsertDefaultCategories(tx: Transaction): void {
  for (const category of DEFAULT_CATEGORIES) {
    if (findCategoryByKey(tx, category.key) === null) {
      insertCategory(tx, { key: category.key, label: null, kind: category.kind, icon: category.icon });
    }
  }
}

/** Idempotent: the finance tracker, then the default categories (AD-18). Takes `tx`. */
export function ensureSeeded(tx: Transaction): Tracker {
  const tracker = upsertFinanceTracker(tx);
  upsertDefaultCategories(tx);
  return tracker;
}

/**
 * Startup step run by the database gate after migrations, in one transaction.
 * Throws only on unexpected database errors, which the gate shows as the retry screen.
 */
export function seedFinance(): Tracker {
  return runInTransaction(ensureSeeded);
}
