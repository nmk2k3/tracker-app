// Date display (AD-7, AD-12). Input is a local calendar date `YYYY-MM-DD`; it is never
// turned into an instant, so no time zone can move it to another day. Month and weekday
// names and the templates come from the locale keys `core.format.*`, not Intl.
import { currentLanguage, translate } from '../i18n/i18n';
import type { Language } from '../i18n/device-language';

/**
 * `short` `1/12` · `Dec 1`; `shortYear` with the year (`1/12/2025` · `Dec 1, 2025`); `long` with the weekday and year; `weekdayShort` the weekday
 * and day without the year (`Thứ Bảy 22/11` · `Sat, Nov 22`); `monthYear` a month header
 * (`Tháng 11, 2026` · `November 2026`); `month` the month alone, for a page title (`Tháng 11` ·
 * `November`); `day` the day of the month alone, for a grid cell.
 */
export type DateVariant = 'short' | 'shortYear' | 'long' | 'weekdayShort' | 'monthYear' | 'month' | 'day';

/** `weekday` is 0 = Sunday, as `Date#getUTCDay`. */
export type DateParts = { year: number; month: number; day: number; weekday: number };

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function daysInMonth(year: number, month: number): number {
  if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** Year, month, day and weekday (0 = Sunday) of a `YYYY-MM-DD` calendar date. */
export function parseLocalDate(isoDate: string): DateParts {
  const match = ISO_DATE.exec(isoDate);
  const [year, month, day] = match ? match.slice(1).map(Number) : [NaN, NaN, NaN];
  if (!match || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new RangeError(`formatDate: expected a YYYY-MM-DD calendar date, got ${isoDate}`);
  }
  // UTC setters serve only as calendar arithmetic for the weekday; no local zone is involved.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return { year, month, day, weekday: date.getUTCDay() };
}

export function formatDateFor(isoDate: string, variant: DateVariant, language: Language): string {
  const { year, month, day, weekday } = parseLocalDate(isoDate);
  return translate(language, `core.format.date.${variant}`, {
    year,
    month,
    day,
    monthShort: translate(language, `core.format.month.short.${month}`),
    monthLong: translate(language, `core.format.month.long.${month}`),
    weekday: translate(language, `core.format.weekday.${weekday}`),
    weekdayShort: translate(language, `core.format.weekdayShort.${weekday}`),
  });
}

/** Formats in the active language (see `DateVariant`); `short` by default. */
export function formatDate(isoDate: string, variant: DateVariant = 'short'): string {
  return formatDateFor(isoDate, variant, currentLanguage());
}

/** The seven weekday initials of a month grid's header, Monday first (AD-7). */
export function weekdayInitialsFor(language: Language): string[] {
  return [1, 2, 3, 4, 5, 6, 0].map((weekday) => translate(language, `core.format.weekdayInitial.${weekday}`));
}

/** `weekdayInitialsFor` in the active language. */
export function weekdayInitials(): string[] {
  return weekdayInitialsFor(currentLanguage());
}
