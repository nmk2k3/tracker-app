// Core setting repository (AD-9, AD-16): takes `tx`; values are strings, callers serialise.
import { eq } from 'drizzle-orm';

import { newId, nowIso, type Transaction } from '../../platform/db';
import { setting } from './schema';

export function getSettingValue(tx: Transaction, key: string): string | null {
  return tx.select({ value: setting.value }).from(setting).where(eq(setting.key, key)).get()?.value ?? null;
}

/** Inserts the key, or updates its value and `updated_at` on the existing row. */
export function upsertSetting(tx: Transaction, key: string, value: string): void {
  const now = nowIso();
  tx.insert(setting)
    .values({ id: newId(), key, value, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: setting.key, set: { value, updatedAt: now } })
    .run();
}
