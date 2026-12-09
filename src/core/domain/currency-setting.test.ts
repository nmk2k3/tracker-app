import { parseCurrencySetting, serializeCurrencySetting } from './currency-setting';

describe('core.currency setting (AD-5)', () => {
  it('round-trips the code and exponent', () => {
    const stored = serializeCurrencySetting({ code: 'USD', exponent: 2 });
    expect(JSON.parse(stored)).toEqual({ code: 'USD', exponent: 2 });
    expect(parseCurrencySetting(stored)).toEqual({ code: 'USD', exponent: 2 });
    expect(parseCurrencySetting(serializeCurrencySetting({ code: 'VND', exponent: 0 }))).toEqual({
      code: 'VND',
      exponent: 0,
    });
  });

  it.each([
    null,
    undefined,
    '',
    'VND',
    '{',
    'null',
    '42',
    '{"code":"vnd","exponent":0}',
    '{"code":"VND"}',
    '{"code":"VND","exponent":-1}',
    '{"code":"VND","exponent":1.5}',
    '{"code":"VND","exponent":"0"}',
    '{"code":"VND","exponent":9}',
  ])('rejects %p', (value) => {
    expect(parseCurrencySetting(value)).toBeNull();
  });
});
