import { initI18n, setLanguage } from '../i18n';
import { formatDate, formatDateFor, parseLocalDate, weekdayInitials, weekdayInitialsFor } from './index';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));

describe('parseLocalDate (AD-7)', () => {
  it.each([
    ['2026-12-01', { year: 2026, month: 12, day: 1, weekday: 2 }],
    ['2026-11-30', { year: 2026, month: 11, day: 30, weekday: 1 }],
    ['2024-02-29', { year: 2024, month: 2, day: 29, weekday: 4 }],
    ['2000-01-01', { year: 2000, month: 1, day: 1, weekday: 6 }],
    ['0099-03-01', { year: 99, month: 3, day: 1, weekday: 0 }],
  ])('%s', (iso, parts) => {
    expect(parseLocalDate(iso)).toEqual(parts);
  });

  it.each([
    '2026-13-01',
    '2026-00-10',
    '2026-02-29',
    '1900-02-29',
    '2026-04-31',
    '2026-1-1',
    '2026-12-01T00:00:00Z',
    '',
  ])('rejects %s', (iso) => {
    expect(() => parseLocalDate(iso)).toThrow(RangeError);
  });
});

describe('formatDateFor', () => {
  it.each([
    ['2026-12-01', 'short', 'vi', '1/12'],
    ['2026-12-01', 'short', 'en', 'Dec 1'],
    ['2026-12-01', 'long', 'vi', 'Thứ Ba, ngày 1 tháng 12 năm 2026'],
    ['2026-12-01', 'long', 'en', 'Tuesday, December 1, 2026'],
    ['2026-11-30', 'long', 'vi', 'Thứ Hai, ngày 30 tháng 11 năm 2026'],
    ['2026-11-30', 'long', 'en', 'Monday, November 30, 2026'],
    ['2026-12-06', 'long', 'vi', 'Chủ nhật, ngày 6 tháng 12 năm 2026'],
    ['2026-12-06', 'long', 'en', 'Sunday, December 6, 2026'],
    ['2026-01-31', 'short', 'en', 'Jan 31'],
    ['2026-11-22', 'weekdayShort', 'vi', 'Chủ nhật 22/11'],
    ['2026-11-21', 'weekdayShort', 'vi', 'Thứ Bảy 21/11'],
    ['2026-11-21', 'weekdayShort', 'en', 'Sat, Nov 21'],
    ['2026-12-07', 'weekdayShort', 'en', 'Mon, Dec 7'],
    ['2026-11-01', 'monthYear', 'vi', 'Tháng 11, 2026'],
    ['2026-11-30', 'monthYear', 'en', 'November 2026'],
    ['2027-01-15', 'monthYear', 'vi', 'Tháng 1, 2027'],
    ['2026-12-13', 'month', 'vi', 'Tháng 12'],
    ['2026-12-13', 'month', 'en', 'December'],
    ['2027-01-05', 'day', 'vi', '5'],
    ['2027-01-25', 'day', 'en', '25'],
  ] as const)('%s %s %s → %s', (iso, variant, language, expected) => {
    expect(formatDateFor(iso, variant, language)).toBe(expected);
  });

  // The calendar date must not shift with the device zone: run with an extreme offset.
  it('never converts through UTC', () => {
    const original = process.env.TZ;
    process.env.TZ = 'Pacific/Kiritimati';
    try {
      expect(formatDateFor('2026-12-01', 'short', 'vi')).toBe('1/12');
      process.env.TZ = 'Pacific/Pago_Pago';
      expect(formatDateFor('2026-12-01', 'long', 'en')).toBe('Tuesday, December 1, 2026');
    } finally {
      process.env.TZ = original;
    }
  });
});

describe('weekdayInitials', () => {
  it('lists the grid header Monday first', () => {
    expect(weekdayInitialsFor('vi')).toEqual(['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']);
    expect(weekdayInitialsFor('en')).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S']);
    initI18n('en');
    expect(weekdayInitials()).toEqual(weekdayInitialsFor('en'));
  });
});

describe('formatDate', () => {
  it('follows the active language and defaults to short', () => {
    initI18n('vi');
    expect(formatDate('2026-12-01')).toBe('1/12');
    setLanguage('en');
    expect(formatDate('2026-12-01', 'long')).toBe('Tuesday, December 1, 2026');
  });
});
