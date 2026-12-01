// @lint-as: src/survey/app/ok-fetch.ts
// @expect: clean
export function vote(url: string) {
  return globalThis.fetch(url, { method: 'POST' });
}
