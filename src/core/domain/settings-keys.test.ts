import {
  isDeclaredSettingKey,
  isReadOnlySettingKey,
  READ_ONLY_SETTING_KEYS,
  SETTING_KEYS,
  settingKeyOwner,
} from './settings-keys';

describe('settings keys (AD-9)', () => {
  it.each([
    ['core.language', 'core'],
    ['core.theme', 'core'],
    ['core.currency', 'core'],
    ['core.setupDoneAt', 'core'],
    ['core.installedOn', 'core'],
    ['finance.lastWalletId', 'finance'],
    ['finance.calendarView', 'finance'],
    ['survey.voted.s1', 'survey'],
    ['survey.choice.s1', 'survey'],
    ['survey.cardDismissed.2026-q1', 'survey'],
  ])('declares %s owned by %s', (key, owner) => {
    expect(isDeclaredSettingKey(key)).toBe(true);
    expect(settingKeyOwner(key)).toBe(owner);
  });

  it('declares exactly the AD-9 exact keys', () => {
    expect(Object.keys(SETTING_KEYS).sort()).toEqual(
      [
        'core.currency',
        'core.installedOn',
        'core.language',
        'core.setupDoneAt',
        'core.theme',
        'finance.calendarView',
        'finance.lastWalletId',
      ].sort(),
    );
  });

  it.each([
    'foo.bar',
    'core.unknown',
    'core',
    '',
    'survey.voted.',
    'survey.voted',
    'survey.voted.a.b',
    'survey.voted. ',
    'survey.unknown.s1',
    'finance.lastWalletId.x',
    'toString',
    'constructor',
  ])('rejects undeclared key %j', (key) => {
    expect(isDeclaredSettingKey(key)).toBe(false);
    expect(settingKeyOwner(key)).toBeNull();
  });
});

describe('read-only setting keys (AD-5, AD-9)', () => {
  it('locks core.currency and finance.lastWalletId, nothing else', () => {
    expect([...READ_ONLY_SETTING_KEYS]).toEqual(['core.currency', 'finance.lastWalletId']);
    expect(isReadOnlySettingKey('finance.lastWalletId')).toBe(true);
    expect(isReadOnlySettingKey('core.currency')).toBe(true);
    expect(isReadOnlySettingKey('core.language')).toBe(false);
  });
});
