// AD-12: every `t('…')` / `translate(lang, '…')` literal in src/ and app/ names a key
// present in both locale files, and so does every key platform/format builds at runtime.
// A plural key passes when both its `_one` and `_other` forms exist.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import en from '../../../locales/en.json';
import vi from '../../../locales/vi.json';
import { CURRENCIES } from '../format/currencies';

const ROOT = path.resolve(__dirname, '../../..');
const SCANNED = ['src', 'app'];
const SOURCE = /\.(ts|tsx)$/;
const TEST = /\.(test|spec)\.(ts|tsx)$/;
const T_LITERAL = /\b(?:t\(\s*|translate\(\s*[^,()]+,\s*)(['"`])([^'"`$]+)\1/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return SOURCE.test(entry.name) && !TEST.test(entry.name) ? [full] : [];
  });
}

function keyLiterals(code: string): string[] {
  return [...code.matchAll(T_LITERAL)].map((match) => match[2]);
}

function lookup(locale: unknown, key: string): unknown {
  return key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      locale,
    );
}

function hasKey(locale: unknown, key: string): boolean {
  if (typeof lookup(locale, key) === 'string') return true;
  return typeof lookup(locale, `${key}_one`) === 'string' && typeof lookup(locale, `${key}_other`) === 'string';
}

const usages = SCANNED.flatMap((dir) => sourceFiles(path.join(ROOT, dir))).flatMap((file) =>
  keyLiterals(readFileSync(file, 'utf8')).map((key) => ({ file: path.relative(ROOT, file), key })),
);

describe('t() key literals', () => {
  it('extracts single, double and template literals but not interpolated ones', () => {
    expect(keyLiterals(`t('a.b'); t("c.d"); t(\`e.f\`); t( 'g' , {}); t(\`h.\${x}\`); at('no'); i18n.t('i.j'); translate(language, 'k.l'); translate('vi', \`m.\${n}\`)`)).toEqual([
      'a.b',
      'c.d',
      'e.f',
      'g',
      'i.j',
      'k.l',
    ]);
  });

  it('resolves plural and nested keys only when present', () => {
    expect(hasKey(en, 'core.money.currency.USD')).toBe(true);
    expect(hasKey(en, 'core.dbError.title')).toBe(true);
    expect(hasKey(en, 'core.dbError')).toBe(false);
    expect(hasKey(en, 'core.doesNotExist')).toBe(false);
  });

  it('finds the keys used by the app', () => {
    expect(usages.map((u) => u.key)).toContain('core.dbError.title');
  });

  it('every literal key exists in vi and en', () => {
    expect(missing(usages)).toEqual([]);
  });

  it('every key platform/format builds at runtime exists in vi and en', () => {
    const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    const keys = [
      ...Object.keys(CURRENCIES).map((code) => `core.money.currency.${code}`),
      ...['expense', 'income', 'negative'].map((sign) => `core.money.sign.${sign}`),
      'core.money.spoken.signed',
      'core.money.spoken.unsigned',
      'core.format.date.short',
      'core.format.date.long',
      ...range(1, 12).flatMap((m) => [`core.format.month.short.${m}`, `core.format.month.long.${m}`]),
      ...range(0, 6).map((d) => `core.format.weekday.${d}`),
    ];
    // Currency names are plural keys: both forms must be present.
    for (const code of Object.keys(CURRENCIES)) {
      for (const locale of [vi, en]) {
        expect(typeof lookup(locale, `core.money.currency.${code}_one`)).toBe('string');
        expect(typeof lookup(locale, `core.money.currency.${code}_other`)).toBe('string');
      }
    }
    expect(missing(keys.map((key) => ({ file: 'platform/format', key })))).toEqual([]);
  });
});

function missing(list: { file: string; key: string }[]): string[] {
  return list.flatMap(({ file, key }) =>
      (
        [
          ['vi', vi],
          ['en', en],
        ] as const
      )
        .filter(([, locale]) => !hasKey(locale, key))
        .map(([name]) => `${file}: ${key} (missing in ${name})`),
  );
}
