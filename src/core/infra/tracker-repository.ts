// Core tracker repository (AD-16): takes `tx`, never opens a transaction.
// `tracker` has no tombstone column; trackers are never deleted in v1.
import { eq } from 'drizzle-orm';

import { newId, nowIso, type Transaction } from '../../platform/db';
import type { Privacy, Tracker, TrackerPrimitive } from '../domain/tracker';
import { tracker } from './schema';

export interface NewTracker {
  primitive: TrackerPrimitive;
  name: string;
  privacy: Privacy;
  privacyLocked?: boolean;
  moduleKey?: string | null;
  settings?: string;
}

const toTracker = (row: typeof tracker.$inferSelect): Tracker => ({
  ...row,
  primitive: row.primitive as TrackerPrimitive,
});

export function insertTracker(tx: Transaction, values: NewTracker): Tracker {
  const now = nowIso();
  const row = tx
    .insert(tracker)
    .values({
      id: newId(),
      primitive: values.primitive,
      name: values.name,
      settings: values.settings ?? '{}',
      privacy: values.privacy,
      privacyLocked: values.privacyLocked ?? false,
      moduleKey: values.moduleKey ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();
  return toTracker(row);
}

export function findTrackerById(tx: Transaction, id: string): Tracker | null {
  const row = tx.select().from(tracker).where(eq(tracker.id, id)).get();
  return row ? toTracker(row) : null;
}

export function findTrackerByModuleKey(tx: Transaction, moduleKey: string): Tracker | null {
  const row = tx.select().from(tracker).where(eq(tracker.moduleKey, moduleKey)).get();
  return row ? toTracker(row) : null;
}

/** Sets the privacy and bumps `updated_at` (AD-8). Returns the updated row, or null if absent. */
export function updateTrackerPrivacy(tx: Transaction, id: string, privacy: Privacy): Tracker | null {
  const row = tx
    .update(tracker)
    .set({ privacy, updatedAt: nowIso() })
    .where(eq(tracker.id, id))
    .returning()
    .get();
  return row ? toTracker(row) : null;
}
