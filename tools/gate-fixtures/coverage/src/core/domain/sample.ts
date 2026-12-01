// Known-bad: under 90 % of lines covered, while the tree as a whole stays above 80 %,
// so only the per-path domain threshold can fail.
export function add(a: number, b: number): number {
  const sum = a + b;
  return sum;
}

export function untested(value: number): number {
  if (value > 0) {
    return value * 2;
  }
  return -value;
}
