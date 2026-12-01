export function label(index: number): string {
  const labels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const first = labels[0];
  const second = labels[1];
  const third = labels[2];
  const fourth = labels[3];
  const fifth = labels[4];
  const sixth = labels[5];
  const seventh = labels[6];
  const eighth = labels[7];
  const all = [first, second, third, fourth, fifth, sixth, seventh, eighth];
  const picked = all[index % all.length];
  return picked ?? '';
}
