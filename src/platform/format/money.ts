// Money display (AD-5, AD-12). Intl supplies only the digits; separators, symbol
// placement, compact suffixes and spoken words come from explicit tables and locale
// keys, so the output is identical on every device.
import { currentLanguage, translate } from '../i18n/i18n';
import type { Language } from '../i18n/device-language';
import { CURRENCIES, DEFAULT_CURRENCY, isCurrencyCode, type CurrencyCode, type SymbolPlacement } from './currencies';
import { LOCALE_TABLES, MINUS, NBSP, PLUS, type LocaleTable } from './locale-tables';

export type MoneyVariant = 'full' | 'compact' | 'spoken';
export type MoneySign = 'none' | 'income' | 'expense' | 'transfer';
export type MoneyOptions = { variant?: MoneyVariant; sign?: MoneySign };
export type MoneyContext = { language: Language; currency: CurrencyCode };

// en-US only for its plain ASCII digits and fixed grouping; its separators are replaced.
const digitFormatters = new Map<number, Intl.NumberFormat>();
function digitFormatter(fractionDigits: number): Intl.NumberFormat {
  let formatter = digitFormatters.get(fractionDigits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      useGrouping: true,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
    digitFormatters.set(fractionDigits, formatter);
  }
  return formatter;
}

/** `scaled / 10^fractionDigits` (scaled ≥ 0) with the locale's separators. */
function digits(scaled: number, fractionDigits: number, table: LocaleTable): string {
  return digitFormatter(fractionDigits)
    .formatToParts(scaled / 10 ** fractionDigits)
    .map((part) => (part.type === 'group' ? table.group : part.type === 'decimal' ? table.decimal : part.value))
    .join('');
}

type Direction = 'plus' | 'minus' | null;

// `shown` is false when the displayed amount is zero, so a rounded-away value is unsigned.
function direction(minor: number, sign: MoneySign, shown = minor !== 0): Direction {
  if (!shown || sign === 'transfer') return null;
  if (sign === 'income') return 'plus';
  if (sign === 'expense' || minor < 0) return 'minus';
  return null;
}

// At most one decimal, trailing zero dropped, no symbol. Rounds half up and rolls over
// to the next tier (999 999 → 1tr, not 1000k).
function compact(absMinor: number, exponent: number, table: LocaleTable): { text: string; zero: boolean } {
  const scale = 10 ** exponent;
  const tiers = [...table.compact, { value: 1, suffix: '' }];
  let index = tiers.findIndex((tier) => absMinor >= tier.value * scale);
  if (index === -1) index = tiers.length - 1;
  let tenths = Math.round((absMinor * 10) / (tiers[index].value * scale));
  if (tenths >= 10_000 && index > 0) {
    index -= 1;
    tenths = Math.round((absMinor * 10) / (tiers[index].value * scale));
  }
  const text = tenths % 10 === 0 ? digits(tenths / 10, 0, table) : digits(tenths, 1, table);
  return { text: `${text}${tiers[index].suffix}`, zero: tenths === 0 };
}

/** Pure formatter: everything it depends on is in its arguments. */
export function formatMoneyFor(minor: number, options: MoneyOptions, context: MoneyContext): string {
  if (!Number.isSafeInteger(minor)) throw new RangeError(`formatMoney: minor units must be an integer, got ${minor}`);
  const { variant = 'full', sign = 'none' } = options;
  const { language } = context;
  const currency = CURRENCIES[context.currency];
  const table = LOCALE_TABLES[language];
  const absMinor = Math.abs(minor);
  const dir = direction(minor, sign);

  if (variant === 'spoken') {
    const amount = digits(absMinor, currency.exponent, table);
    // CLDR: an amount shown with fraction digits ("1.00") always takes the plural form.
    const name = translate(language, `core.money.currency.${currency.code}`, {
      count: currency.exponent === 0 ? absMinor : 2,
    });
    if (!dir) return translate(language, 'core.money.spoken.unsigned', { amount, currency: name });
    const signWord = translate(language, `core.money.sign.${sign === 'none' ? 'negative' : sign}`);
    return translate(language, 'core.money.spoken.signed', { sign: signWord, amount, currency: name });
  }

  const signFor = (d: Direction) => (d === 'plus' ? PLUS : d === 'minus' ? MINUS : '');
  if (variant === 'compact') {
    const { text, zero } = compact(absMinor, currency.exponent, table);
    return `${signFor(direction(minor, sign, !zero))}${text}`;
  }
  const { sign: signText, amount, symbol, placement } = fullParts(absMinor, dir, context);
  return placement === 'prefix' ? `${signText}${symbol}${amount}` : `${signText}${amount}${NBSP}${symbol}`;
}

/** The pieces of a `full` amount, so a display can set the symbol apart from the digits. */
export type MoneyParts = { sign: string; amount: string; symbol: string; placement: SymbolPlacement };

function fullParts(absMinor: number, dir: Direction, context: MoneyContext): MoneyParts {
  const currency = CURRENCIES[context.currency];
  const { symbol, placement } = currency.display[context.language];
  const sign = dir === 'plus' ? PLUS : dir === 'minus' ? MINUS : '';
  return { sign, amount: digits(absMinor, currency.exponent, LOCALE_TABLES[context.language]), symbol, placement };
}

/**
 * The `full` form of `formatMoneyFor` in pieces: joined as `sign symbol amount` (prefix)
 * or `sign amount NBSP symbol` (suffix), they are exactly its output.
 */
export function formatMoneyPartsFor(minor: number, sign: MoneySign, context: MoneyContext): MoneyParts {
  if (!Number.isSafeInteger(minor)) throw new RangeError(`formatMoney: minor units must be an integer, got ${minor}`);
  return fullParts(Math.abs(minor), direction(minor, sign), context);
}

let appCurrency: CurrencyCode = DEFAULT_CURRENCY;

/** Sets the app currency (AD-5, `core.currency`). Defaults to VND. */
export function configureFormat({ currency }: { currency: string }): void {
  if (!isCurrencyCode(currency)) throw new RangeError(`configureFormat: unknown currency ${currency}`);
  appCurrency = currency;
}

export function appCurrencyCode(): CurrencyCode {
  return appCurrency;
}

/** `formatMoneyPartsFor` in the active language and the app currency. */
export function formatMoneyParts(minor: number, sign: MoneySign = 'none'): MoneyParts {
  return formatMoneyPartsFor(minor, sign, { language: currentLanguage(), currency: appCurrency });
}

/** Formats in the active language and the app currency. */
export function formatMoney(minor: number, options: MoneyOptions = {}): string {
  return formatMoneyFor(minor, options, { language: currentLanguage(), currency: appCurrency });
}
