// UX-DR4: the paper canvas of primary screens. 1px dots in `dot-grid` at a 16px pitch,
// drawn behind the content on `surface-base`. Decorative only: never put it behind
// numbers inside cards or sheets.
import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';

import { useTheme } from './theme';

export function DotGridCanvas({
  children,
  style,
  testID,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const { colors, spacing } = useTheme();
  // useId output contains ':' which breaks `url(#…)` references.
  const patternId = `dot-grid-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const pitch = spacing.dotGridPitch;

  return (
    <View style={[styles.canvas, { backgroundColor: colors.surfaceBase }, style]} testID={testID}>
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        testID="dot-grid"
      >
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern id={patternId} width={pitch} height={pitch} patternUnits="userSpaceOnUse">
              <Circle cx={pitch / 2} cy={pitch / 2} r={0.5} fill={colors.dotGrid} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </Svg>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1 },
});
