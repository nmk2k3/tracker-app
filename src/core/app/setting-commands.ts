// The core settings port (AD-9): only keys declared in core/domain/settings-keys.ts.
import { runInTransaction } from '../../platform/db';
import { fail, ok, type Result } from '../domain/result';
import { isDeclaredSettingKey } from '../domain/settings-keys';
import { getSettingValue, upsertSetting } from '../infra/setting-repository';
import { CORE_ERRORS } from './error-codes';

/** The stored value, or null when the key has never been set. */
export function getSetting(key: string): Result<string | null> {
  if (!isDeclaredSettingKey(key)) return fail(CORE_ERRORS.settingKeyUnknown);
  return runInTransaction((tx) => ok(getSettingValue(tx, key)));
}

/** Writes a string value; callers serialise anything else. */
export function setSetting(key: string, value: string): Result<string> {
  if (!isDeclaredSettingKey(key)) return fail(CORE_ERRORS.settingKeyUnknown);
  return runInTransaction((tx) => {
    upsertSetting(tx, key, value);
    return ok(value);
  });
}
