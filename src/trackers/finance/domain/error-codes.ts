// Finance command error codes: namespaced i18n keys present in both locale files (AD-12).
export const FINANCE_ERRORS = {
  languageUnknown: 'finance.languageUnknown',
  currencyUnknown: 'finance.currencyUnknown',
  openingBalanceInvalid: 'finance.openingBalanceInvalid',
  startDateInvalid: 'finance.startDateInvalid',
  startDateInFuture: 'finance.startDateInFuture',
  setupFailed: 'finance.setupFailed',
  amountInvalid: 'finance.amountInvalid',
  noteTooLong: 'finance.noteTooLong',
  dateInvalid: 'finance.dateInvalid',
  dateInFuture: 'finance.dateInFuture',
  walletNotFound: 'finance.walletNotFound',
  walletArchived: 'finance.walletArchived',
  walletBeforeStart: 'finance.walletBeforeStart',
  categoryNotFound: 'finance.categoryNotFound',
  saveFailed: 'finance.saveFailed',
} as const;
