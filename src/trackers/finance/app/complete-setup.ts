// First launch (AD-5, AD-18): one command writes `core.language`, `core.currency`, the
// `cash` wallet, `core.installedOn` and `core.setupDoneAt` in one transaction, so nothing
// persists until setup finishes and a failure leaves nothing behind.
import { CORE_ERRORS } from '../../../core/app/error-codes';
import { readSetting, upsertSettings } from '../../../core/app/setting-commands';
import { today } from '../../../core/domain/calendar';
import { serializeCurrencySetting } from '../../../core/domain/currency-setting';
import { fail, ok, type Result } from '../../../core/domain/result';
import { nowIso, runInTransaction } from '../../../platform/db';
import { CURRENCIES, isCurrencyCode } from '../../../platform/format';
import { isLanguage } from '../../../platform/i18n';
import { FINANCE_ERRORS } from '../domain/error-codes';
import { validateSetup, type SetupInput } from '../domain/setup';
import { CASH_WALLET_KEY, type Wallet } from '../domain/wallet';
import { insertWallet } from '../infra/wallet-repository';

/** `cashStartDate` defaults to today. */
export type CompleteSetupInput = Omit<SetupInput, 'cashStartDate'> & { cashStartDate?: string };

/** Returned when setup already finished (e.g. a second device tap or a stale screen). */
export const SETUP_ALREADY_DONE = CORE_ERRORS.setupAlreadyDone;

/**
 * Rejected with `core.setupAlreadyDone` once `core.setupDoneAt` exists. An unexpected
 * database error rolls everything back and returns `finance.setupFailed`, so the
 * screen can show it and the user can retry. Never throws.
 */
export function completeSetup(request: CompleteSetupInput): Result<Wallet> {
  // Read once, so validation, the default start date and `core.installedOn` agree.
  const day = today();
  const input: SetupInput = { ...request, cashStartDate: request.cashStartDate ?? day };
  const invalid = validateSetup(input, { today: day, isLanguage, isCurrency: isCurrencyCode });
  if (invalid) return fail(invalid);
  const currency = CURRENCIES[input.currency as keyof typeof CURRENCIES];

  try {
    return runInTransaction((tx) => {
      if (readSetting(tx, 'core.setupDoneAt') !== null) return fail<Wallet>(SETUP_ALREADY_DONE);
      upsertSettings(tx, {
        'core.language': input.language,
        'core.currency': serializeCurrencySetting({ code: currency.code, exponent: currency.exponent }),
      });
      const wallet = insertWallet(tx, {
        key: CASH_WALLET_KEY,
        name: null,
        type: 'cash',
        openingBalance: input.cashOpeningBalance,
        startDate: input.cashStartDate,
      });
      upsertSettings(tx, { 'core.installedOn': day, 'core.setupDoneAt': nowIso() });
      return ok(wallet);
    });
  } catch (error) {
    if (__DEV__) console.error('completeSetup failed', error);
    return fail(FINANCE_ERRORS.setupFailed);
  }
}
