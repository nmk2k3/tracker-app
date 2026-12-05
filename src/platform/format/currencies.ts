// App currencies (AD-5): ISO 4217 code, minor-unit exponent and, per UI language, the
// symbol and where it goes. Explicit so output never depends on the OS formatter.
import type { Language } from '../i18n/device-language';

export type SymbolPlacement = 'prefix' | 'suffix';

export type CurrencyDisplay = { symbol: string; placement: SymbolPlacement };

export type Currency = {
  code: string;
  exponent: number;
  display: Record<Language, CurrencyDisplay>;
};

export const CURRENCIES = {
  VND: {
    code: 'VND',
    exponent: 0,
    display: { vi: { symbol: '₫', placement: 'suffix' }, en: { symbol: '₫', placement: 'prefix' } },
  },
  USD: {
    code: 'USD',
    exponent: 2,
    display: { vi: { symbol: 'US$', placement: 'suffix' }, en: { symbol: '$', placement: 'prefix' } },
  },
} as const satisfies Record<string, Currency>;

export type CurrencyCode = keyof typeof CURRENCIES;

export const DEFAULT_CURRENCY: CurrencyCode = 'VND';

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && Object.hasOwn(CURRENCIES, value);
}

/**
 * The notes people count cash in, largest first, in minor units. First launch offers
 * them as "add" chips for the opening balance of the cash wallet. Keyed by every
 * currency, so adding a currency without its denominations fails typecheck.
 */
export const DENOMINATIONS = {
  VND: [500_000, 200_000, 100_000, 50_000, 20_000, 10_000],
  USD: [10_000, 5_000, 2_000, 1_000, 500, 100],
} as const satisfies Record<CurrencyCode, readonly number[]>;
