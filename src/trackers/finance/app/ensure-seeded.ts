// Finance seeding (AD-15, AD-18): the finance tracker exists exactly once after startup.
// Never creates wallets; default categories arrive with their table (Story 1.5).
import { upsertModuleTracker } from '../../../core/app/module-tracker';
import type { Tracker } from '../../../core/domain/tracker';
import { runInTransaction, type Transaction } from '../../../platform/db';

export const FINANCE_MODULE_KEY = 'finance';

/** Idempotent: upserts the finance tracker by `module_key`. Takes `tx` (AD-16). */
export function ensureSeeded(tx: Transaction): Tracker {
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
 * Startup step run by the database gate after migrations, in one transaction.
 * Throws only on unexpected database errors, which the gate shows as the retry screen.
 */
export function seedFinance(): Tracker {
  return runInTransaction(ensureSeeded);
}
