// App currencies (AD-5): ISO 4217 code, minor-unit exponent and, per UI language, the
// symbol and where it goes. Explicit so output never depends on the OS formatter.
import type { Language } from '../i18n/device-language';

export type SymbolPlacement = 'prefix' | 'suffix';

export type CurrencyDisplay = { symbol: string; placement: SymbolPlacement };

/** The round flag mark drawn beside a currency (src/ui/flag.tsx). */
export type FlagId = 'vn' | 'us';

export type Currency = {
  code: string;
  exponent: number;
  display: Record<Language, CurrencyDisplay>;
  flag: FlagId;
};

export const CURRENCIES = {
  VND: {
    code: 'VND',
    exponent: 0,
    display: { vi: { symbol: '₫', placement: 'suffix' }, en: { symbol: '₫', placement: 'prefix' } },
    flag: 'vn',
  },
  USD: {
    code: 'USD',
    exponent: 2,
    display: { vi: { symbol: 'US$', placement: 'suffix' }, en: { symbol: '$', placement: 'prefix' } },
    flag: 'us',
  },
} as const satisfies Record<string, Currency>;

export type CurrencyCode = keyof typeof CURRENCIES;

export const DEFAULT_CURRENCY: CurrencyCode = 'VND';

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && Object.hasOwn(CURRENCIES, value);
}

