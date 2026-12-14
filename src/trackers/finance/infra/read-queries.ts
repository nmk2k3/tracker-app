// Read queries for finance's live hooks (AD-9, AD-14, AD-17): drizzle query builders, no
// raw `sql`, every one excluding tombstones. Each query's FROM table is the one whose
// changes re-run it (drizzle's useLiveQuery listens to that table only), so usage and
// "has entries" read core `entry` (joined read-only) rather than `fin_entry`.
import { and, asc, count, eq, isNull } from 'drizzle-orm';

import { entry, tracker } from '../../../core/infra/schema';
import type { AppDatabase } from '../../../platform/db';
import { FINANCE_MODULE_KEY } from '../domain/module';
import { finCategory, finEntry, finWallet } from './schema';

/** Live categories (archived ones included; the domain decides what to offer). */
export function categoriesQuery(db: AppDatabase) {
  return db
    .select()
    .from(finCategory)
    .where(isNull(finCategory.deletedAt))
    .orderBy(asc(finCategory.createdAt), asc(finCategory.id));
}

/** Live wallets, archived ones included, oldest first. */
export function walletsQuery(db: AppDatabase) {
  return db
    .select()
    .from(finWallet)
    .where(isNull(finWallet.deletedAt))
    .orderBy(asc(finWallet.createdAt), asc(finWallet.id));
}

const liveFinanceEntry = and(eq(tracker.moduleKey, FINANCE_MODULE_KEY), isNull(entry.deletedAt));

/** Live finance entries per category id (`entry.subject_key`, AD-3). */
export function categoryUsageQuery(db: AppDatabase) {
  return db
    .select({ categoryId: entry.subjectKey, uses: count() })
    .from(entry)
    .innerJoin(tracker, eq(entry.trackerId, tracker.id))
    .where(liveFinanceEntry)
    .groupBy(entry.subjectKey);
}

/** One live finance entry id, or none. */
export function anyEntryQuery(db: AppDatabase) {
  return db
    .select({ id: entry.id })
    .from(entry)
    .innerJoin(tracker, eq(entry.trackerId, tracker.id))
    .where(liveFinanceEntry)
    .limit(1);
}

/**
 * Every live finance entry with its wallet and category, for Home's figures and feed
 * (AD-6, AD-14). It follows `entry` only (its FROM table): `fin_entry` is joined, and a
 * change to it alone would not re-run the query. So every command that changes an entry's
 * finance row (Story 1.8 edits included) must also write its `entry` row (`updated_at`).
 */
export function homeEntriesQuery(db: AppDatabase) {
  return db
    .select({
      id: entry.id,
      occurredOn: entry.occurredOn,
      value: entry.value,
      kind: entry.kind,
      note: entry.note,
      createdAt: entry.createdAt,
      walletId: finEntry.walletId,
      categoryId: finEntry.categoryId,
    })
    .from(entry)
    .innerJoin(tracker, eq(entry.trackerId, tracker.id))
    .innerJoin(finEntry, eq(finEntry.entryId, entry.id))
    .where(liveFinanceEntry);
}
