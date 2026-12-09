// Finance domain rules for first launch (AD-5, AD-7, AD-18).
import en from '../../../../locales/en.json';
import vi from '../../../../locales/vi.json';
import { FINANCE_ERRORS } from './error-codes';
import { isValidOpeningBalance, MAX_AMOUNT_MINOR } from './money';
import { validateSetup, type SetupInput } from './setup';
import { isWalletType, walletLabelKey, WALLET_TYPES } from './wallet';

describe('money limits', () => {
  it('MAX_AMOUNT_MINOR is 12 significant digits', () => {
    expect(MAX_AMOUNT_MINOR).toBe(10 ** 12 - 1);
    expect(String(MAX_AMOUNT_MINOR)).toHaveLength(12);
  });

  it.each([
    [0, true],
    [1500000, true],
    [MAX_AMOUNT_MINOR, true],
    [MAX_AMOUNT_MINOR + 1, false],
    [-1, false],
    [1.5, false],
    [Number.NaN, false],
    ['100', false],
    [null, false],
  ])('isValidOpeningBalance(%p) is %p', (value, expected) => {
    expect(isValidOpeningBalance(value)).toBe(expected);
  });
});

describe('wallets', () => {
  it('has the three AD-3 types', () => {
    expect(WALLET_TYPES).toEqual(['cash', 'bank', 'ewallet']);
    expect(isWalletType('bank')).toBe(true);
    expect(isWalletType('credit')).toBe(false);
    expect(isWalletType(1)).toBe(false);
  });

  it('labels a seeded wallet from i18n unless renamed', () => {
    expect(walletLabelKey({ key: 'cash', name: null })).toBe('finance.wallet.cash');
    expect(walletLabelKey({ key: 'cash', name: 'Ví' })).toBeNull();
    expect(walletLabelKey({ key: null, name: 'Ví' })).toBeNull();
  });
});

describe('validateSetup', () => {
  const rules = {
    today: '2026-12-03',
    isLanguage: (v: string) => v === 'vi' || v === 'en',
    isCurrency: (v: string) => v === 'VND' || v === 'USD',
  };
  const valid: SetupInput = {
    language: 'vi',
    currency: 'VND',
    cashOpeningBalance: 1500000,
    cashStartDate: '2026-12-03',
  };

  it('accepts valid input, including a zero balance and a past start', () => {
    expect(validateSetup(valid, rules)).toBeNull();
    expect(validateSetup({ ...valid, cashOpeningBalance: 0, cashStartDate: '2026-01-01' }, rules)).toBeNull();
  });

  it.each([
    [{ language: 'fr' }, FINANCE_ERRORS.languageUnknown],
    [{ currency: 'EUR' }, FINANCE_ERRORS.currencyUnknown],
    [{ cashOpeningBalance: -1 }, FINANCE_ERRORS.openingBalanceInvalid],
    [{ cashOpeningBalance: MAX_AMOUNT_MINOR + 1 }, FINANCE_ERRORS.openingBalanceInvalid],
    [{ cashOpeningBalance: 0.5 }, FINANCE_ERRORS.openingBalanceInvalid],
    [{ cashStartDate: '2026-02-30' }, FINANCE_ERRORS.startDateInvalid],
    [{ cashStartDate: '2026-12-04' }, FINANCE_ERRORS.startDateInFuture],
  ])('rejects %o with %s', (patch, code) => {
    expect(validateSetup({ ...valid, ...patch }, rules)).toBe(code);
  });
});

describe('FINANCE_ERRORS', () => {
  const resolve = (locale: unknown, dotted: string) =>
    dotted
      .split('.')
      .reduce<unknown>(
        (node, key) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[key] : undefined),
        locale,
      );

  it.each(Object.values(FINANCE_ERRORS))('%s has a non-empty string in en and vi', (code) => {
    for (const locale of [en, vi]) {
      const text = resolve(locale, code);
      expect(typeof text).toBe('string');
      expect((text as string).trim()).not.toBe('');
    }
  });

  it('every wallet type and the cash wallet have labels', () => {
    for (const locale of [en, vi]) {
      for (const type of WALLET_TYPES) expect(typeof resolve(locale, `finance.walletType.${type}`)).toBe('string');
      expect(typeof resolve(locale, 'finance.wallet.cash')).toBe('string');
    }
  });
});
