// The one numpad reducer (AD-5) behind every amount input: entry, transfer, wallet and
// setup. It holds a canonical buffer of digits, never a localized string, and
// `parseMoney` is the only way to turn it into minor units.
import type { Language } from '../i18n/device-language';
import { CURRENCIES, type CurrencyCode } from './currencies';
import { LOCALE_TABLES, NBSP } from './locale-tables';

/**
 * `int` holds the integer digits without leading zeros (`''` before any digit, `'0'`
 * for a typed zero). `frac` is null until the decimal key is pressed, then the
 * fraction digits typed so far.
 */
export type NumpadBuffer = { readonly int: string; readonly frac: string | null };

export type NumpadDigit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
export type NumpadKey = NumpadDigit | '000' | 'decimal' | 'backspace' | 'clear';

/** Amounts carry at most 12 significant digits in minor units, fraction included. */
export const MAX_SIGNIFICANT_DIGITS = 12;
/** The largest amount the numpad can produce, in minor units (10^12 − 1). */
export const MAX_MINOR_UNITS = 10 ** MAX_SIGNIFICANT_DIGITS - 1;

export const EMPTY_BUFFER: NumpadBuffer = { int: '', frac: null };

const DIGITS = /^\d*$/;

function appendInt(int: string, digits: string, exponent: number): string {
  const next = (int + digits).replace(/^0+(?=\d)/, '');
  // Integer digits plus the exponent's fraction digits must fit in 12.
  const significant = next === '0' ? 0 : next.length;
  return significant + exponent > MAX_SIGNIFICANT_DIGITS ? int : next;
}

/**
 * Applies one key press. `000` works only for zero-exponent currencies and `decimal`
 * only for the others; a second decimal, a fraction digit beyond the exponent and a
 * digit beyond 12 significant digits are ignored. `clear` is the long press on
 * backspace. An ignored key returns the same buffer object.
 */
export function pressNumpadKey(buffer: NumpadBuffer, key: NumpadKey, exponent: number): NumpadBuffer {
  switch (key) {
    case 'clear':
      return EMPTY_BUFFER;
    case 'backspace':
      if (buffer.frac !== null) {
        return buffer.frac === '' ? { int: buffer.int, frac: null } : { int: buffer.int, frac: buffer.frac.slice(0, -1) };
      }
      return buffer.int === '' ? buffer : { int: buffer.int.slice(0, -1), frac: null };
    case 'decimal':
      if (exponent === 0 || buffer.frac !== null) return buffer;
      return { int: buffer.int === '' ? '0' : buffer.int, frac: '' };
    case '000':
      return exponent === 0 ? withInt(buffer, appendInt(buffer.int, '000', exponent)) : buffer;
    default:
      if (buffer.frac !== null) {
        return buffer.frac.length >= exponent ? buffer : { int: buffer.int, frac: buffer.frac + key };
      }
      return withInt(buffer, appendInt(buffer.int, key, exponent));
  }
}

// An ignored key returns the same buffer, so React state setters can bail out.
function withInt(buffer: NumpadBuffer, int: string): NumpadBuffer {
  return int === buffer.int ? buffer : { int, frac: buffer.frac };
}

export type ParseMoneyOptions = { allowZero?: boolean };

/**
 * The buffer in minor units, or null when it is not a valid amount: zero (unless
 * `allowZero`, e.g. an opening balance), over `MAX_MINOR_UNITS`, or malformed.
 * Never parses a display string.
 */
export function parseMoney(buffer: NumpadBuffer, exponent: number, { allowZero = false }: ParseMoneyOptions = {}): number | null {
  const frac = buffer.frac ?? '';
  if (!DIGITS.test(buffer.int) || !DIGITS.test(frac) || frac.length > exponent) return null;
  const int = buffer.int.replace(/^0+/, '');
  if (int.length + exponent > MAX_SIGNIFICANT_DIGITS) return null;
  const minor = Number(int || '0') * 10 ** exponent + Number(frac.padEnd(exponent, '0') || '0');
  if (minor > MAX_MINOR_UNITS) return null;
  if (minor === 0 && !allowZero) return null;
  return minor;
}

/**
 * Adds `minor` units to the buffer, as a denomination chip does. The result is the
 * canonical buffer of the new total: no fraction for a zero-exponent currency, and for
 * the others the fraction stays hidden only when it was never typed and the total is
 * whole. Ignored (same buffer object) when the buffer is malformed, `minor` is not a
 * positive integer, or the total would pass `MAX_MINOR_UNITS` (the numpad's 12 digits).
 */
export function addMinorUnits(buffer: NumpadBuffer, minor: number, exponent: number): NumpadBuffer {
  if (!Number.isSafeInteger(minor) || minor <= 0) return buffer;
  const current = parseMoney(buffer, exponent, { allowZero: true });
  if (current === null) return buffer;
  const total = current + minor;
  if (total > MAX_MINOR_UNITS) return buffer;
  if (exponent === 0) return { int: String(total), frac: null };
  const scale = 10 ** exponent;
  const fraction = total % scale;
  const int = String((total - fraction) / scale);
  if (buffer.frac === null && fraction === 0) return { int, frac: null };
  return { int, frac: String(fraction).padStart(exponent, '0') };
}

function group(int: string, separator: string): string {
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/** The locale's decimal separator, the label of the numpad's decimal key. */
export function decimalSeparator(language: Language): string {
  return LOCALE_TABLES[language].decimal;
}

/**
 * The buffer as the user is typing it, with the locale's separators and the currency
 * symbol: `1.500.000 ₫`, `$12.5`. An empty buffer shows `0`.
 */
export function bufferToDisplay(buffer: NumpadBuffer, context: { language: Language; currency: CurrencyCode }): string {
  const table = LOCALE_TABLES[context.language];
  const int = group(buffer.int === '' ? '0' : buffer.int, table.group);
  const amount = buffer.frac === null ? int : `${int}${table.decimal}${buffer.frac}`;
  const { symbol, placement } = CURRENCIES[context.currency].display[context.language];
  return placement === 'prefix' ? `${symbol}${amount}` : `${amount}${NBSP}${symbol}`;
}
