// The stored form of `core.currency` (AD-5): the ISO 4217 code and its minor-unit
// exponent, as JSON. Which codes the app supports is platform/format's concern.

export type CurrencySetting = { code: string; exponent: number };

const ISO_CODE = /^[A-Z]{3}$/;

export function serializeCurrencySetting(currency: CurrencySetting): string {
  return JSON.stringify({ code: currency.code, exponent: currency.exponent });
}

/** The stored currency, or null when the value is absent or malformed. */
export function parseCurrencySetting(value: string | null | undefined): CurrencySetting | null {
  if (!value) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== 'object') return null;
  const { code, exponent } = parsed as Record<string, unknown>;
  if (typeof code !== 'string' || !ISO_CODE.test(code)) return null;
  if (typeof exponent !== 'number' || !Number.isInteger(exponent) || exponent < 0 || exponent > 4) return null;
  return { code, exponent };
}
