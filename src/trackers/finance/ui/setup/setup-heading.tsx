// The top of each setup step (DESIGN.md setup-step): a 48dp bar with back on the left
// (step 2 only) and the step counter "1/2" small on the right, then the question.
import { Text, View } from 'react-native';

import { useT } from '../../../../platform/i18n';
import { Icon } from '../../../../ui/icons';
import { TapTarget } from '../../../../ui/tap-target';
import { useTheme } from '../../../../ui/theme';

export const SETUP_STEPS = 2;

export function SetupTopBar({ step, onBack }: { step: number; onBack?: () => void }) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  const back = t('finance.setup.back');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: spacing.tapMin, paddingHorizontal: spacing[2] }}>
      {onBack ? (
        <TapTarget
          accessibilityRole="button"
          accessibilityLabel={back}
          onPress={onBack}
          testID="setup.back"
          style={{ flexDirection: 'row', gap: spacing[1], paddingHorizontal: spacing[2] }}
        >
          <Icon name="caret-left" color={colors.inkPrimary} size={18} />
          <Text style={[typography.label, { color: colors.inkPrimary }]}>{back}</Text>
        </TapTarget>
      ) : null}
      <Text
        accessibilityLabel={t('finance.setup.stepCountSpoken', { current: step, total: SETUP_STEPS })}
        style={[typography.meta, { marginLeft: 'auto', paddingHorizontal: spacing[2], color: colors.inkSecondary }]}
        testID="setup.stepCount"
      >
        {t('finance.setup.stepCount', { current: step, total: SETUP_STEPS })}
      </Text>
    </View>
  );
}

export function SetupTitle({ children }: { children: string }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <Text accessibilityRole="header" style={[typography.title, { color: colors.inkPrimary, marginTop: spacing[4], marginBottom: spacing[5] }]}>
      {children}
    </Text>
  );
}
