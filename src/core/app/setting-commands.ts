// The core settings port (AD-9): only keys declared in core/domain/settings-keys.ts.
import { runInTransaction, type Transaction } from '../../platform/db';
import { fail, ok, type Result } from '../domain/result';
import { isDeclaredSettingKey, isReadOnlySettingKey, type SettingKey } from '../domain/settings-keys';
import { getSettingValue, upsertSetting } from '../infra/setting-repository';
import { CORE_ERRORS } from './error-codes';

/** The stored value, or null when the key has never been set. */
export function getSetting(key: string): Result<string | null> {
  if (!isDeclaredSettingKey(key)) return fail(CORE_ERRORS.settingKeyUnknown);
  return runInTransaction((tx) => ok(getSettingValue(tx, key)));
}

/**
 * Writes a string value; callers serialise anything else. Read-only keys such as
 * `core.currency` are rejected (`core.settingReadOnly`): only their owning command
 * writes them, through `upsertSettings` inside its own transaction.
 */
export function setSetting(key: string, value: string): Result<string> {
  if (!isDeclaredSettingKey(key)) return fail(CORE_ERRORS.settingKeyUnknown);
  if (isReadOnlySettingKey(key)) return fail(CORE_ERRORS.settingReadOnly);
  return runInTransaction((tx) => {
    upsertSetting(tx, key, value);
    return ok(value);
  });
}

// Core operations for module commands (AD-16): they take `tx` and never open a transaction.

function assertDeclared(key: string): asserts key is SettingKey {
  // A programming error, not an expected failure: the caller passes literal keys.
  if (!isDeclaredSettingKey(key)) throw new RangeError(`Undeclared setting key ${key}`);
}

/** Reads a declared key inside the caller's transaction; null when it has never been set. */
export function readSetting(tx: Transaction, key: SettingKey): string | null {
  assertDeclared(key);
  return getSettingValue(tx, key);
}

/**
 * Writes several declared keys inside the caller's transaction, read-only keys included:
 * the calling command is the one owner allowed to write them (e.g. `completeSetup`).
 */
export function upsertSettings(tx: Transaction, values: Partial<Record<SettingKey, string>>): void {
  for (const [key, value] of Object.entries(values)) {
    assertDeclared(key);
    if (value !== undefined) upsertSetting(tx, key, value);
  }
}
