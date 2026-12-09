// Core entry repository (AD-16, AD-17): takes `tx`; every read excludes tombstones.
import { and, asc, eq, isNull } from 'drizzle-orm';

import { newId, nowIso, type Transaction } from '../../platform/db';
import type { Entry } from '../domain/tracker';
import { entry } from './schema';

export interface NewEntry {
  trackerId: string;
  occurredOn: string;
  value?: number | null;
  kind?: string | null;
  subjectKey?: string | null;
  note?: string | null;
}

export function insertEntry(tx: Transaction, values: NewEntry): Entry {
  const now = nowIso();
  return tx
    .insert(entry)
    .values({
      id: newId(),
      trackerId: values.trackerId,
      occurredOn: values.occurredOn,
      value: values.value ?? null,
      kind: values.kind ?? null,
      subjectKey: values.subjectKey ?? null,
      note: values.note ?? null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();
}

/** A live entry by id; null when absent or tombstoned. */
export function findEntryById(tx: Transaction, id: string): Entry | null {
  return (
    tx
      .select()
      .from(entry)
      .where(and(eq(entry.id, id), isNull(entry.deletedAt)))
      .get() ?? null
  );
}

/** A tracker's live entries, oldest day first, then by creation. */
export function listEntriesByTracker(tx: Transaction, trackerId: string): Entry[] {
  return tx
    .select()
    .from(entry)
    .where(and(eq(entry.trackerId, trackerId), isNull(entry.deletedAt)))
    .orderBy(asc(entry.occurredOn), asc(entry.createdAt), asc(entry.id))
    .all();
}
