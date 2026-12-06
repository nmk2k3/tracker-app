// Finance command error codes: namespaced i18n keys present in both locale files (AD-12).
export const FINANCE_ERRORS = {
  languageUnknown: 'finance.languageUnknown',
  currencyUnknown: 'finance.currencyUnknown',
  openingBalanceInvalid: 'finance.openingBalanceInvalid',
  startDateInvalid: 'finance.startDateInvalid',
  startDateInFuture: 'finance.startDateInFuture',
  setupFailed: 'finance.setupFailed',
} as const;
