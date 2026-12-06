// Core command error codes: namespaced i18n keys present in both locale files (AD-12).
export const CORE_ERRORS = {
  trackerNameRequired: 'core.trackerNameRequired',
  trackerPrivacyLocked: 'core.trackerPrivacyLocked',
  trackerNotFound: 'core.trackerNotFound',
  settingKeyUnknown: 'core.settingKeyUnknown',
  settingReadOnly: 'core.settingReadOnly',
  setupAlreadyDone: 'core.setupAlreadyDone',
} as const;
