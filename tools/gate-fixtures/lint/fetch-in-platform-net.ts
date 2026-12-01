// @lint-as: src/platform/net/ok-fetch.ts
// @expect: clean
export function post(url: string, body: string) {
  return fetch(url, { method: 'POST', body });
}
