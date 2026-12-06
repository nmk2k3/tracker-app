// Finance money limits (AD-5). Commands check them; the numpad cannot exceed them.
// domain/ cannot import platform/ (AD-2), so the value is stated here and
// finance app/ tests pin it to platform/format's MAX_MINOR_UNITS.

/** 12 significant digits in minor units, fraction included: the numpad's own limit. */
export const MAX_AMOUNT_MINOR = 999_999_999_999;

/** Opening balances are whole minor units, 0 ≤ balance ≤ MAX_AMOUNT_MINOR (v1: no credit wallets). */
export function isValidOpeningBalance(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= MAX_AMOUNT_MINOR;
}

/** Entry and transfer amounts are whole minor units, 0 < amount ≤ MAX_AMOUNT_MINOR (AD-5). */
export function isValidAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= MAX_AMOUNT_MINOR;
}
