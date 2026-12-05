// DESIGN.md save-button and text-button: the primary action of a sheet or setup step
// (full width, 48px, accent) and its quiet secondary action. Both are TapTargets. A text
// button is accent when it is a link; `tone="ink"` keeps it quiet beside a primary
// action or as a sheet's dismiss, where accent would compete with the primary action.
import { Text } from 'react-native';

import { TapTarget } from './tap-target';
import { useTheme } from './theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
};

export function PrimaryButton({ label, onPress, disabled = false, testID }: ButtonProps) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <TapTarget
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      style={{
        alignSelf: 'stretch',
        height: spacing.tapMin,
        borderRadius: radius.md,
        backgroundColor: disabled ? colors.surfaceSunken : colors.accent,
      }}
    >
      <Text style={[typography.label, { color: disabled ? colors.inkDisabled : colors.onAccent }]}>{label}</Text>
    </TapTarget>
  );
}

export function TextButton({ label, onPress, disabled = false, testID, tone = 'accent' }: ButtonProps & { tone?: 'accent' | 'ink' }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <TapTarget
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      style={{ alignSelf: 'center', paddingHorizontal: spacing[4] }}
    >
      <Text style={[typography.label, { color: disabled ? colors.inkDisabled : tone === 'ink' ? colors.inkPrimary : colors.accent }]}>{label}</Text>
    </TapTarget>
  );
}
