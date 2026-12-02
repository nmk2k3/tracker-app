// Per-language number tables (AD-12). Separators and compact suffixes live here rather
// than in Intl, so every device prints the same thing. Month and weekday names and the
// date templates are locale keys (`core.format.*`).
import type { Language } from '../i18n/device-language';

/** U+00A0: keeps an amount and its symbol on one line. */
export const NBSP = '\u00A0';
/** U+2212 MINUS SIGN (AD-12), never the ASCII hyphen. */
export const MINUS = '\u2212';
export const PLUS = '+';

export type CompactTier = { value: number; suffix: string };

export type LocaleTable = {
  group: string;
  decimal: string;
  /** Largest first. Values are in major units. */
  compact: readonly CompactTier[];
};

export const LOCALE_TABLES: Record<Language, LocaleTable> = {
  vi: {
    group: '.',
    decimal: ',',
    compact: [
      { value: 1e9, suffix: 'tỷ' },
      { value: 1e6, suffix: 'tr' },
      { value: 1e3, suffix: 'k' },
    ],
  },
  en: {
    group: ',',
    decimal: '.',
    compact: [
      { value: 1e9, suffix: 'B' },
      { value: 1e6, suffix: 'M' },
      { value: 1e3, suffix: 'k' },
    ],
  },
};
