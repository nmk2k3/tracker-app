// @lint-as: src/trackers/finance/app/bad-fetch.ts
// @expect: no-restricted-globals
export function load(url: string) {
  return fetch(url);
}
