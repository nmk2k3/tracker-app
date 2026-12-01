// @lint-as: src/core/app/bad-computed-fetch.ts
// @expect: no-restricted-syntax
export function load(url: string) {
  return globalThis['fetch'](url);
}
