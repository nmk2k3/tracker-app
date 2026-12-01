// @lint-as: src/ui/bad-xhr.ts
// @expect: no-restricted-globals
export function open() {
  return new XMLHttpRequest();
}
