// @lint-as: src/ui/bad-socket.ts
// @expect: no-restricted-globals x2
export function open(url: string) {
  return [new WebSocket(url), new EventSource(url)];
}
