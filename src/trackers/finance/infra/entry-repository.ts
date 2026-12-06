// Finance entry repository (AD-3, AD-16): the `fin_entry` extension row of a core entry.
// Takes `tx`; the core `entry` row itself is written by core, through its operations.
import { nowIso, type Transaction } from '../../../platform/db';
import { finEntry } from './schema';

export type FinEntry = typeof finEntry.$inferSelect;

export type NewFinEntry = {
  entryId: string;
  walletId: string;
  categoryId: string;
};

export function insertFinEntry(tx: Transaction, values: NewFinEntry): FinEntry {
  const now = nowIso();
  return tx
    .insert(finEntry)
    .values({ ...values, createdAt: now, updatedAt: now })
    .returning()
    .get();
}
