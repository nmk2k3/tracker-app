// The step counter and question at the top of each setup step (DESIGN.md setup-step).
import { Text } from 'react-native';

import { useTheme } from '../../../../ui/theme';

export function SetupHeading({ kicker, title }: { kicker: string; title: string }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <>
      <Text style={[typography.meta, { color: colors.inkSecondary, marginBottom: spacing[2] }]}>{kicker}</Text>
      <Text accessibilityRole="header" style={[typography.title, { color: colors.inkPrimary, marginBottom: spacing[4] }]}>
        {title}
      </Text>
    </>
  );
}
