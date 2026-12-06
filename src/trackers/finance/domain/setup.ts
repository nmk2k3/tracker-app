// First-launch input rules (AD-5, AD-7, AD-18). Pure: today and the supported languages
// and currencies are passed in.
import { isLocalDate } from '../../../core/domain/calendar';
import { FINANCE_ERRORS } from './error-codes';
import { isValidOpeningBalance } from './money';

export type SetupInput = {
  language: string;
  currency: string;
  cashOpeningBalance: number;
  cashStartDate: string;
};

export type SetupRules = {
  today: string;
  isLanguage: (value: string) => boolean;
  isCurrency: (value: string) => boolean;
};

/** The first error code for `input`, or null when it is valid. */
export function validateSetup(input: SetupInput, rules: SetupRules): string | null {
  if (!rules.isLanguage(input.language)) return FINANCE_ERRORS.languageUnknown;
  if (!rules.isCurrency(input.currency)) return FINANCE_ERRORS.currencyUnknown;
  if (!isValidOpeningBalance(input.cashOpeningBalance)) return FINANCE_ERRORS.openingBalanceInvalid;
  if (!isLocalDate(input.cashStartDate)) return FINANCE_ERRORS.startDateInvalid;
  // `YYYY-MM-DD` strings order as dates.
  if (input.cashStartDate > rules.today) return FINANCE_ERRORS.startDateInFuture;
  return null;
}
