// DESIGN.md settings-row as a radio: 56px, label left, optional detail right, hairline
// divider, grouped in a rounded card. Used by first launch and Settings.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { TapTarget } from './tap-target';
import { useTheme } from './theme';

export function RadioGroup({ label, children, testID }: { label: string; children: ReactNode; testID?: string }) {
  const { colors, radius } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      testID={testID}
      style={{ borderWidth: 1, borderColor: colors.borderHairline, borderRadius: radius.md, overflow: 'hidden' }}
    >
      {children}
    </View>
  );
}

export function RadioRow({
  label,
  detail,
  selected,
  onPress,
  last = false,
  testID,
}: {
  label: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
  /** The last row of its group draws no divider. */
  last?: boolean;
  testID?: string;
}) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <TapTarget
      accessibilityRole="radio"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      testID={testID}
      style={{
        height: 56,
        flexDirection: 'row',
        justifyContent: 'flex-start',
        gap: spacing[3],
        paddingHorizontal: spacing[3],
        backgroundColor: colors.surfaceRaised,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.borderHairline,
      }}
    >
      <View
        testID={testID ? `${testID}.indicator` : undefined}
        style={{
          width: 20,
          height: 20,
          borderRadius: radius.full,
          borderWidth: selected ? 6 : 2,
          borderColor: selected ? colors.accent : colors.inkSecondary,
        }}
      />
      <Text style={[typography.body, { flex: 1, color: colors.inkPrimary }]}>{label}</Text>
      {detail ? <Text style={[typography.meta, { color: colors.inkSecondary }]}>{detail}</Text> : null}
    </TapTarget>
  );
}
