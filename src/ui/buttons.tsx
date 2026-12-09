// DESIGN.md save-button, pill-button, round-button and text-button: the primary action
// of a sheet (full width, 48px, accent), a compact primary action that sits at the end
// of a row (pill), a floating icon action (56px circle), and the quiet secondary action.
// All are TapTargets. A text button is accent when it is a link; `tone="ink"` keeps it
// quiet beside a primary action or as a sheet's dismiss, where accent would compete.
import { Text } from 'react-native';

import { Icon, type IconName } from './icons';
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

export function TextButton({
  label,
  onPress,
  disabled = false,
  testID,
  tone = 'accent',
}: ButtonProps & { tone?: 'accent' | 'ink' }) {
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
      <Text
        style={[
          typography.label,
          { color: disabled ? colors.inkDisabled : tone === 'ink' ? colors.inkPrimary : colors.accent },
        ]}
      >
        {label}
      </Text>
    </TapTarget>
  );
}

/** A compact accent pill (48px high, sized to its label), with an optional trailing icon. */
export function PillButton({ label, onPress, disabled = false, testID, icon }: ButtonProps & { icon?: IconName }) {
  const { colors, radius, spacing, typography } = useTheme();
  const ink = disabled ? colors.inkDisabled : colors.onAccent;
  return (
    <TapTarget
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      style={{
        flexDirection: 'row',
        gap: spacing[2],
        height: spacing.tapMin,
        paddingLeft: spacing[5],
        paddingRight: icon ? spacing[4] : spacing[5],
        borderRadius: radius.full,
        backgroundColor: disabled ? colors.surfaceSunken : colors.accent,
      }}
    >
      <Text style={[typography.label, { color: ink }]}>{label}</Text>
      {icon ? <Icon name={icon} color={ink} size={18} /> : null}
    </TapTarget>
  );
}

/** DESIGN.md round-button: the 56px accent circle (like the add button) carrying one icon. */
export const ROUND_BUTTON_SIZE = 56;

export function RoundButton({ label, onPress, disabled = false, testID, icon }: ButtonProps & { icon: IconName }) {
  const { scheme, colors, radius } = useTheme();
  return (
    <TapTarget
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      style={{
        width: ROUND_BUTTON_SIZE,
        height: ROUND_BUTTON_SIZE,
        borderRadius: radius.full,
        backgroundColor: disabled ? colors.surfaceSunken : colors.accent,
        // DESIGN.md Elevation: one soft shadow in light; tone alone separates in dark.
        boxShadow: scheme === 'light' && !disabled ? '0px 2px 12px rgba(31, 29, 26, 0.12)' : undefined,
      }}
    >
      <Icon name={icon} color={disabled ? colors.inkDisabled : colors.onAccent} size={26} />
    </TapTarget>
  );
}
