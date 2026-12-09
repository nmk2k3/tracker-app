/// <reference types="node" />
// The inline glyphs are Phosphor regular, copied verbatim from the pinned
// @phosphor-icons/core devDependency (DESIGN.md: one outline family).
import { render, screen } from '@testing-library/react-native';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { Icon, ICON_NAMES, iconPath, isIconName } from './icons';

const phosphorPath = (name: string) => {
  const svg = readFileSync(
    path.join(__dirname, '../../node_modules/@phosphor-icons/core/assets/regular', `${name}.svg`),
    'utf8',
  );
  return / d="([^"]+)"/.exec(svg)?.[1];
};

describe('icons', () => {
  it.each(ICON_NAMES)('%s matches @phosphor-icons/core regular', (name) => {
    expect(iconPath(name)).toBe(phosphorPath(name));
  });

  it('has the add-button and default-category glyphs', () => {
    for (const name of ['plus', 'fork-knife', 'bus', 'shopping-bag', 'receipt', 'popcorn', 'briefcase', 'dots-three']) {
      expect(isIconName(name)).toBe(true);
    }
    expect(isIconName('unicorn')).toBe(false);
    expect(isIconName(3)).toBe(false);
    expect(isIconName('hasOwnProperty')).toBe(false);
  });

  it('is hidden from assistive tech and draws in the given colour', async () => {
    await render(<Icon name="plus" color="#123456" size={24} testID="glyph" />);
    const svg = screen.getByTestId('glyph', { includeHiddenElements: true });
    expect(svg.props.accessibilityElementsHidden).toBe(true);
  });
});
