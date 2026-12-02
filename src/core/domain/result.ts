/**
 * The outcome of a command (AD-9): expected failures are values, never throws.
 * `code` is a namespaced i18n key present in both locale files (AD-12).
 */
export type Result<T> = { ok: true; value: T } | { ok: false; code: string };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });
export const fail = <T = never>(code: string): Result<T> => ({ ok: false, code });
