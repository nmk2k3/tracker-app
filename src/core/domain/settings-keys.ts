// Every persistent setting key, declared with its owner (AD-9). The settings port
// rejects anything not declared here.

export type SettingOwner = 'core' | 'finance' | 'survey';

/** Exact keys and the module that owns each. */
export const SETTING_KEYS = {
  'core.language': 'core',
  'core.theme': 'core',
  'core.currency': 'core',
  'core.setupDoneAt': 'core',
  'core.installedOn': 'core',
  'finance.lastWalletId': 'finance',
  'finance.calendarView': 'finance',
} as const satisfies Record<string, SettingOwner>;

/** Per-id keys: `<prefix>.<id>` with a non-empty id. */
export const SETTING_KEY_PATTERNS = {
  'survey.voted': 'survey',
  'survey.choice': 'survey',
  'survey.cardDismissed': 'survey',
} as const satisfies Record<string, SettingOwner>;

type ExactKey = keyof typeof SETTING_KEYS;
type PatternPrefix = keyof typeof SETTING_KEY_PATTERNS;
export type SettingKey = ExactKey | `${PatternPrefix}.${string}`;

// An id is one non-empty segment: no dots, no whitespace.
const ID = /^[^.\s]+$/;

/** The owner of a declared key, or null when the key is not declared. */
export function settingKeyOwner(key: string): SettingOwner | null {
  if (Object.hasOwn(SETTING_KEYS, key)) return SETTING_KEYS[key as ExactKey];
  for (const prefix of Object.keys(SETTING_KEY_PATTERNS) as PatternPrefix[]) {
    if (key.startsWith(`${prefix}.`) && ID.test(key.slice(prefix.length + 1))) {
      return SETTING_KEY_PATTERNS[prefix];
    }
  }
  return null;
}

export function isDeclaredSettingKey(key: string): key is SettingKey {
  return settingKeyOwner(key) !== null;
}

/**
 * Keys the settings port never writes. `core.currency` is written only by finance
 * `completeSetup`, inside the transaction that creates the first wallet, so it is locked
 * whenever a wallet exists (AD-5). `finance.lastWalletId` is written only by `logEntry`,
 * inside its transaction (AD-9).
 */
export const READ_ONLY_SETTING_KEYS: ReadonlySet<string> = new Set<SettingKey>([
  'core.currency',
  'finance.lastWalletId',
]);

export function isReadOnlySettingKey(key: string): boolean {
  return READ_ONLY_SETTING_KEYS.has(key);
}
