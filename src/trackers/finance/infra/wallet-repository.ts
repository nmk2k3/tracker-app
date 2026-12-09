// Wallet repository (AD-16, AD-17): takes `tx`; every read excludes tombstoned wallets.
import { and, asc, eq, isNull } from 'drizzle-orm';

import { newId, nowIso, type Transaction } from '../../../platform/db';
import type { Wallet, WalletType } from '../domain/wallet';
import { finWallet } from './schema';

export type NewWallet = {
  key: string | null;
  name: string | null;
  type: WalletType;
  openingBalance: number;
  startDate: string;
};

export function insertWallet(tx: Transaction, wallet: NewWallet): Wallet {
  const now = nowIso();
  return tx
    .insert(finWallet)
    .values({ id: newId(), ...wallet, createdAt: now, updatedAt: now })
    .returning()
    .get();
}

export function findWalletByKey(tx: Transaction, key: string): Wallet | null {
  return (
    tx
      .select()
      .from(finWallet)
      .where(and(eq(finWallet.key, key), isNull(finWallet.deletedAt)))
      .get() ?? null
  );
}

/** A live wallet by id (archived ones included); null when absent or tombstoned. */
export function findWalletById(tx: Transaction, id: string): Wallet | null {
  return (
    tx
      .select()
      .from(finWallet)
      .where(and(eq(finWallet.id, id), isNull(finWallet.deletedAt)))
      .get() ?? null
  );
}

/** Every live wallet, archived ones included, oldest first. */
export function listWallets(tx: Transaction): Wallet[] {
  return tx
    .select()
    .from(finWallet)
    .where(isNull(finWallet.deletedAt))
    .orderBy(asc(finWallet.createdAt), asc(finWallet.id))
    .all();
}
