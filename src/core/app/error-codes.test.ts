// Every core error code is a key with a non-empty string in both locale files (AD-12).
import en from '../../../locales/en.json';
import vi from '../../../locales/vi.json';
import { CORE_ERRORS } from './error-codes';

function resolve(locale: unknown, dotted: string): unknown {
  return dotted
    .split('.')
    .reduce<unknown>(
      (node, key) => (node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[key] : undefined),
      locale,
    );
}

describe('CORE_ERRORS', () => {
  it.each(Object.values(CORE_ERRORS))('%s has a non-empty string in en and vi', (code) => {
    for (const locale of [en, vi]) {
      const text = resolve(locale, code);
      expect(typeof text).toBe('string');
      expect((text as string).trim()).not.toBe('');
    }
  });
});
