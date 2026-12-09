import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { DotGridCanvas } from './dot-grid-canvas';
import { ThemeProvider } from './theme';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => 'light' }));

type Node = { type: string; props: Record<string, unknown>; children: (Node | string)[] | null };

function findByType(node: unknown, type: string): Node[] {
  if (!node || typeof node !== 'object') return [];
  const list = (Array.isArray(node) ? node : [node]) as Node[];
  return list.flatMap((n) => [
    ...(n.type === type ? [n] : []),
    ...(n.children ?? []).flatMap((c) => findByType(c, type)),
  ]);
}

describe('DotGridCanvas', () => {
  it.each([
    ['light', '#FBF8F1', '#D6CEBE'],
    ['dark', '#1A1917', '#3A3631'],
  ] as const)('draws %s 1px dots at a 16px pitch on surface-base, behind its content', async (scheme, base, dot) => {
    await render(
      <ThemeProvider preference={scheme}>
        <DotGridCanvas>
          <Text>content</Text>
        </DotGridCanvas>
      </ThemeProvider>,
    );
    const tree = screen.toJSON();
    expect(StyleSheet.flatten(findByType(tree, 'View')[0].props.style as object)).toMatchObject({
      backgroundColor: base,
    });

    const [pattern] = findByType(tree, 'RNSVGPattern');
    expect(pattern.props).toMatchObject({ width: 16, height: 16 });
    const [circle] = findByType(tree, 'RNSVGCircle');
    expect(circle.props).toMatchObject({ cx: 8, cy: 8, r: 0.5 });
    // react-native-svg passes colors as opaque ARGB integers.
    expect(circle.props.fill).toEqual({ type: 0, payload: 0xff000000 + parseInt(dot.slice(1), 16) });
    const [rect] = findByType(tree, 'RNSVGRect');
    expect(rect.props.fill).toMatchObject({ type: 1, brushRef: pattern.props.name });

    const grid = screen.getByTestId('dot-grid', { includeHiddenElements: true });
    expect(grid.props.pointerEvents).toBe('none');
    expect(grid.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(screen.getByText('content')).toBeTruthy();
  });
});
