// Core entry operations for module commands (AD-3, AD-16): they take `tx` and never open
// a transaction. A module writes `entry` only through these, never through core infra.
import type { Transaction } from '../../platform/db';
import type { Entry } from '../domain/tracker';
import { insertEntry, type NewEntry } from '../infra/entry-repository';

export type { NewEntry };

/** Inserts a live entry with a new UUIDv7 id and timestamps, inside the caller's transaction. */
export function insertTrackerEntry(tx: Transaction, values: NewEntry): Entry {
  return insertEntry(tx, values);
}
