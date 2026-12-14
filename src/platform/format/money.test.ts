import { initI18n, setLanguage } from '../i18n';
import {
  appCurrencyCode,
  configureFormat,
  formatMoney,
  formatMoneyFor,
  formatMoneyParts,
  formatMoneyPartsFor,
  MINUS,
  NBSP,
  type MoneySign,
} from './index';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));

const vi = { language: 'vi', currency: 'VND' } as const;
const en = { language: 'en', currency: 'VND' } as const;
const viUsd = { language: 'vi', currency: 'USD' } as const;
const enUsd = { language: 'en', currency: 'USD' } as const;

describe('formatMoneyFor full (AD-12 pinned outputs)', () => {
  it.each([
    [1250000, vi, `1.250.000${NBSP}₫`],
    [999, vi, `999${NBSP}₫`],
    [0, vi, `0${NBSP}₫`],
    [1250000, en, '₫1,250,000'],
    [1250, enUsd, '$12.50'],
    [1250, viUsd, `12,50${NBSP}US$`],
    [5, enUsd, '$0.05'],
    [123456789012, enUsd, '$1,234,567,890.12'],
    [999999999999, vi, `999.999.999.999${NBSP}₫`],
  ])('%d %o → %s', (minor, context, expected) => {
    expect(formatMoneyFor(minor, { variant: 'full' }, context)).toBe(expected);
  });

  it('defaults to full with no sign', () => {
    expect(formatMoneyFor(35000, {}, vi)).toBe(`35.000${NBSP}₫`);
  });

  it('uses U+00A0 before the symbol and U+2212 for minus', () => {
    expect(formatMoneyFor(1250000, {}, vi)).toBe('1.250.000 ₫');
    expect(formatMoneyFor(-35000, {}, vi).charCodeAt(0)).toBe(0x2212);
  });
});

describe('signs', () => {
  it.each([
    [35000, 'expense', `${MINUS}35.000${NBSP}₫`],
    [35000, 'income', `+35.000${NBSP}₫`],
    [35000, 'transfer', `35.000${NBSP}₫`],
    [-35000, 'none', `${MINUS}35.000${NBSP}₫`],
    [35000, 'none', `35.000${NBSP}₫`],
    [-35000, 'transfer', `35.000${NBSP}₫`],
    [0, 'expense', `0${NBSP}₫`],
  ] as const)('vi %d %s → %s', (minor, sign, expected) => {
    expect(formatMoneyFor(minor, { sign }, vi)).toBe(expected);
  });

  it.each([
    [1250, 'expense', `${MINUS}$12.50`],
    [1250, 'income', '+$12.50'],
    [-1250, 'none', `${MINUS}$12.50`],
  ] as const)('en USD %d %s → %s', (minor, sign, expected) => {
    expect(formatMoneyFor(minor, { sign }, enUsd)).toBe(expected);
  });
});

describe('compact', () => {
  it.each([
    [35000, '35k'],
    [1200000, '1,2tr'],
    [999, '999'],
    [1000000000, '1tỷ'],
    [1000, '1k'],
    [1500, '1,5k'],
    [1250000, '1,3tr'],
    [999999, '1tr'],
    [1500000000000, '1.500tỷ'],
    [0, '0'],
  ])('vi VND %d → %s', (minor, expected) => {
    expect(formatMoneyFor(minor, { variant: 'compact' }, vi)).toBe(expected);
  });

  it.each([
    [35000, '35k'],
    [1200000, '1.2M'],
    [1000000000, '1B'],
    [999, '999'],
  ])('en VND %d → %s', (minor, expected) => {
    expect(formatMoneyFor(minor, { variant: 'compact' }, en)).toBe(expected);
  });

  it.each([
    [1250, enUsd, '12.5'],
    [1200, enUsd, '12'],
    [99996, enUsd, '1k'],
    [350000, enUsd, '3.5k'],
    [1250, viUsd, '12,5'],
  ] as const)('USD %d → %s', (minor, context, expected) => {
    expect(formatMoneyFor(minor, { variant: 'compact' }, context)).toBe(expected);
  });

  it('applies signs', () => {
    expect(formatMoneyFor(35000, { variant: 'compact', sign: 'expense' }, vi)).toBe(`${MINUS}35k`);
    expect(formatMoneyFor(35000, { variant: 'compact', sign: 'income' }, vi)).toBe('+35k');
    expect(formatMoneyFor(-1200000, { variant: 'compact' }, vi)).toBe(`${MINUS}1,2tr`);
  });

  it('drops the sign when a sub-unit amount rounds to zero', () => {
    expect(formatMoneyFor(4, { variant: 'compact', sign: 'expense' }, enUsd)).toBe('0');
    expect(formatMoneyFor(4, { variant: 'compact', sign: 'income' }, enUsd)).toBe('0');
    expect(formatMoneyFor(-4, { variant: 'compact' }, enUsd)).toBe('0');
    expect(formatMoneyFor(5, { variant: 'compact', sign: 'expense' }, enUsd)).toBe(`${MINUS}0.1`);
    expect(formatMoneyFor(4, { sign: 'expense' }, enUsd)).toBe(`${MINUS}$0.04`);
  });
});

describe('spoken', () => {
  it.each([
    [35000, 'expense', vi, 'chi 35.000 đồng'],
    [35000, 'income', vi, 'thu 35.000 đồng'],
    [35000, 'transfer', vi, '35.000 đồng'],
    [-35000, 'none', vi, 'âm 35.000 đồng'],
    [35000, 'none', vi, '35.000 đồng'],
    [35000, 'expense', en, 'spent 35,000 dong'],
    [35000, 'income', en, 'received 35,000 dong'],
    [-35000, 'none', en, 'minus 35,000 dong'],
    [1250, 'expense', enUsd, 'spent 12.50 US dollars'],
    [100, 'none', enUsd, '1.00 US dollars'],
    [1, 'none', en, '1 dong'],
    [1250, 'income', viUsd, 'thu 12,50 đô la Mỹ'],
  ] as const)('%d %s %o → %s', (minor, sign, context, expected) => {
    expect(formatMoneyFor(minor, { variant: 'spoken', sign }, context)).toBe(expected);
  });
});

describe('formatMoney (active language, app currency)', () => {
  afterEach(() => configureFormat({ currency: 'VND' }));

  it('defaults to VND and follows the active language', () => {
    initI18n('vi');
    expect(appCurrencyCode()).toBe('VND');
    expect(formatMoney(1250000)).toBe(`1.250.000${NBSP}₫`);
    expect(formatMoney(35000, { variant: 'spoken', sign: 'expense' })).toBe('chi 35.000 đồng');
    setLanguage('en');
    expect(formatMoney(35000, { variant: 'compact' })).toBe('35k');
    expect(formatMoney(1250000)).toBe('₫1,250,000');
  });

  it('uses the configured currency', () => {
    initI18n('en');
    configureFormat({ currency: 'USD' });
    expect(appCurrencyCode()).toBe('USD');
    expect(formatMoney(1250)).toBe('$12.50');
    setLanguage('vi');
    expect(formatMoney(1250)).toBe(`12,50${NBSP}US$`);
  });

  it('rejects an unknown currency and non-integer minor units', () => {
    expect(() => configureFormat({ currency: 'XYZ' })).toThrow(RangeError);
    expect(appCurrencyCode()).toBe('VND');
    expect(() => formatMoney(12.5)).toThrow(RangeError);
    expect(() => formatMoney(Number.NaN)).toThrow(RangeError);
  });
});

describe('formatMoneyPartsFor', () => {
  const join = ({ sign, amount, symbol, placement }: ReturnType<typeof formatMoneyPartsFor>) =>
    placement === 'prefix' ? `${sign}${symbol}${amount}` : `${sign}${amount}${NBSP}${symbol}`;

  it.each([
    [1_250_000, 'none', vi],
    [-25_000, 'none', vi],
    [25_000, 'expense', vi],
    [25_000, 'income', en],
    [1250, 'transfer', enUsd],
    [0, 'expense', viUsd],
  ] as const)('%d (%s) joins back to the full format', (minor, sign, context) => {
    expect(join(formatMoneyPartsFor(minor, sign as MoneySign, context))).toBe(
      formatMoneyFor(minor, { sign: sign as MoneySign }, context),
    );
  });

  it('sets the symbol apart from the digits', () => {
    expect(formatMoneyPartsFor(-4_975_000, 'none', vi)).toEqual({
      sign: MINUS,
      amount: '4.975.000',
      symbol: '₫',
      placement: 'suffix',
    });
    expect(formatMoneyPartsFor(1250, 'none', enUsd)).toEqual({
      sign: '',
      amount: '12.50',
      symbol: '$',
      placement: 'prefix',
    });
  });

  it('rejects a non-integer, and uses the active language and app currency', () => {
    expect(() => formatMoneyPartsFor(1.5, 'none', vi)).toThrow(RangeError);
    expect(formatMoneyParts(25_000).amount).toBe(
      formatMoneyFor(25_000, {}, { language: 'vi', currency: appCurrencyCode() }).split(NBSP)[0],
    );
  });
});
