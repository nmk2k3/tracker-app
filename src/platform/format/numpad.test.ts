// The shared numpad reducer and parseMoney (AD-5, TEA P0-003, P0-004).
import {
  bufferToDisplay,
  decimalSeparator,
  EMPTY_BUFFER,
  MAX_MINOR_UNITS,
  NBSP,
  parseMoney,
  pressNumpadKey,
  type NumpadBuffer,
  type NumpadKey,
} from './index';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));

const press = (keys: NumpadKey[], exponent: number, from: NumpadBuffer = EMPTY_BUFFER) =>
  keys.reduce((buffer, key) => pressNumpadKey(buffer, key, exponent), from);

const VND = 0;
const USD = 2;

describe('numpad VND (exponent 0)', () => {
  // The spec's matrix row lists keys 1, 5, 000, 000 for 1.500.000; `000` appends three
  // zeros, so those keys make 15.000.000 and 1.500.000 is 1, 5, 0, 0, 000.
  it('000 appends three zeros: 1, 5, 000, 000 make 15000000', () => {
    const buffer = press(['1', '5', '000', '000'], VND);
    expect(buffer).toEqual({ int: '15000000', frac: null });
    expect(bufferToDisplay(buffer, { language: 'vi', currency: 'VND' })).toBe(`15.000.000${NBSP}₫`);
  });

  it('keys 1, 5, 0, 0, 000 make 1500000 and show 1.500.000 ₫', () => {
    const buffer = press(['1', '5', '0', '0', '000'], VND);
    expect(buffer).toEqual({ int: '1500000', frac: null });
    expect(parseMoney(buffer, VND)).toBe(1500000);
    expect(bufferToDisplay(buffer, { language: 'vi', currency: 'VND' })).toBe(`1.500.000${NBSP}₫`);
    expect(bufferToDisplay(buffer, { language: 'en', currency: 'VND' })).toBe('₫1,500,000');
  });

  it('ignores the 13th digit', () => {
    const twelve = press(['9', '9', '9', '000', '000', '000'], VND);
    expect(twelve.int).toHaveLength(12);
    expect(pressNumpadKey(twelve, '1', VND)).toBe(twelve);
    expect(pressNumpadKey(twelve, '000', VND)).toBe(twelve);
    expect(parseMoney(twelve, VND)).toBe(999000000000);
  });

  it('ignores 000 when it would pass 12 digits, without a partial append', () => {
    const eleven = press(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '1'], VND);
    expect(pressNumpadKey(eleven, '000', VND)).toBe(eleven);
  });

  it('ignores the decimal key', () => {
    const buffer = press(['1', 'decimal', '5'], VND);
    expect(buffer).toEqual({ int: '15', frac: null });
  });

  it('drops leading zeros', () => {
    expect(press(['0'], VND)).toEqual({ int: '0', frac: null });
    expect(press(['0', '0', '7'], VND)).toEqual({ int: '7', frac: null });
    expect(press(['000'], VND)).toEqual({ int: '0', frac: null });
    expect(press(['000', '5'], VND)).toEqual({ int: '5', frac: null });
  });

  it('backspace removes the last digit, clear empties', () => {
    expect(press(['1', '2', 'backspace'], VND)).toEqual({ int: '1', frac: null });
    expect(press(['1', 'backspace', 'backspace'], VND)).toEqual(EMPTY_BUFFER);
    expect(press(['1', '2', 'clear'], VND)).toEqual(EMPTY_BUFFER);
  });

  it('backspace on an empty buffer returns the same buffer', () => {
    expect(pressNumpadKey(EMPTY_BUFFER, 'backspace', VND)).toBe(EMPTY_BUFFER);
    const empty = { int: '', frac: null };
    expect(pressNumpadKey(empty, 'backspace', USD)).toBe(empty);
  });
});

describe('numpad USD (exponent 2)', () => {
  it('keys 1, 2, ., 5, 0, 9 make 12.50; the third decimal is ignored', () => {
    const buffer = press(['1', '2', 'decimal', '5', '0', '9'], USD);
    expect(buffer).toEqual({ int: '12', frac: '50' });
    expect(parseMoney(buffer, USD)).toBe(1250);
    expect(bufferToDisplay(buffer, { language: 'en', currency: 'USD' })).toBe('$12.50');
    expect(bufferToDisplay(buffer, { language: 'vi', currency: 'USD' })).toBe(`12,50${NBSP}US$`);
  });

  it('ignores a second separator', () => {
    expect(press(['1', 'decimal', '5', 'decimal', '2'], USD)).toEqual({ int: '1', frac: '52' });
  });

  it('ignores 000', () => {
    expect(press(['1', '000'], USD)).toEqual({ int: '1', frac: null });
  });

  it('shows the fraction as typed', () => {
    expect(bufferToDisplay(press(['1', '2', 'decimal'], USD), { language: 'en', currency: 'USD' })).toBe('$12.');
    expect(bufferToDisplay(press(['1', '2', 'decimal', '5'], USD), { language: 'en', currency: 'USD' })).toBe('$12.5');
    expect(parseMoney(press(['1', '2', 'decimal', '5'], USD), USD)).toBe(1250);
    expect(parseMoney(press(['1', '2', 'decimal'], USD), USD)).toBe(1200);
  });

  it('a leading separator starts at 0', () => {
    const buffer = press(['decimal', '0', '5'], USD);
    expect(buffer).toEqual({ int: '0', frac: '05' });
    expect(parseMoney(buffer, USD)).toBe(5);
    expect(bufferToDisplay(buffer, { language: 'en', currency: 'USD' })).toBe('$0.05');
  });

  it('allows 10 integer digits so the minor units stay within 12', () => {
    const ten = press(['9', '9', '9', '9', '9', '9', '9', '9', '9', '9'], USD);
    expect(pressNumpadKey(ten, '9', USD)).toBe(ten);
    const full = press(['decimal', '9', '9'], USD, ten);
    expect(parseMoney(full, USD)).toBe(MAX_MINOR_UNITS);
  });

  it('backspace removes fraction digits, then the separator, then integer digits', () => {
    const buffer = press(['1', 'decimal', '5'], USD);
    expect(press(['backspace'], USD, buffer)).toEqual({ int: '1', frac: '' });
    expect(press(['backspace', 'backspace'], USD, buffer)).toEqual({ int: '1', frac: null });
    expect(press(['backspace', 'backspace', 'backspace'], USD, buffer)).toEqual(EMPTY_BUFFER);
  });
});

describe('parseMoney', () => {
  it('rejects zero unless allowZero', () => {
    expect(parseMoney(EMPTY_BUFFER, VND)).toBeNull();
    expect(parseMoney({ int: '0', frac: null }, VND)).toBeNull();
    expect(parseMoney({ int: '0', frac: '00' }, USD)).toBeNull();
    expect(parseMoney(EMPTY_BUFFER, VND, { allowZero: true })).toBe(0);
    expect(parseMoney({ int: '0', frac: '' }, USD, { allowZero: true })).toBe(0);
  });

  it('rejects anything over MAX_MINOR_UNITS', () => {
    expect(MAX_MINOR_UNITS).toBe(999_999_999_999);
    expect(parseMoney({ int: '999999999999', frac: null }, VND)).toBe(MAX_MINOR_UNITS);
    expect(parseMoney({ int: '1000000000000', frac: null }, VND)).toBeNull();
    expect(parseMoney({ int: '10000000000', frac: null }, USD)).toBeNull();
  });

  it('accepts leading zeros in a hand-built buffer', () => {
    expect(parseMoney({ int: '000000000000042', frac: null }, VND)).toBe(42);
  });

  it.each([
    { int: '1a', frac: null },
    { int: '1', frac: 'x' },
    { int: '1', frac: '123' },
    { int: '1.5', frac: null },
  ])('rejects malformed %o', (buffer) => {
    expect(parseMoney(buffer, USD)).toBeNull();
  });
});

describe('display helpers', () => {
  it('shows 0 for an empty buffer', () => {
    expect(bufferToDisplay(EMPTY_BUFFER, { language: 'vi', currency: 'VND' })).toBe(`0${NBSP}₫`);
  });

  it('labels the decimal key with the locale separator', () => {
    expect(decimalSeparator('vi')).toBe(',');
    expect(decimalSeparator('en')).toBe('.');
  });
});
