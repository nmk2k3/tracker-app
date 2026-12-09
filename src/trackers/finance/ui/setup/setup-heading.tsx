// The top of each setup step (DESIGN.md setup-step): a 48dp bar with the progress dots
// in the middle, back on the leading side (step 2) and the quiet "Bỏ qua" on the
// trailing side (step 2), then the question as the screen's header.
import { Platform, Text, View } from 'react-native';

import { useT } from '../../../../platform/i18n';
import { Icon } from '../../../../ui/icons';
import { TapTarget } from '../../../../ui/tap-target';
import { useTheme } from '../../../../ui/theme';

export const SETUP_STEPS = 2;
const DOT = 6;
const CURRENT_DOT = 20;
/** The bar's own inset; with the skip target's trailing padding it lands on the content margin. */
export const BAR_INSET = 4;
export const SKIP_TRAILING_INSET = 12;

/** One dot per step; the current one is a short ink dash. Read as "Bước 1 trên 2". */
export function ProgressDots({ step }: { step: number }) {
  const t = useT();
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={t('finance.setup.stepCountSpoken', {
        current: step,
        total: SETUP_STEPS,
      })}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[1] + 2,
      }}
      testID="setup.stepCount"
    >
      {Array.from({ length: SETUP_STEPS }, (_, index) => {
        const current = index + 1 === step;
        return (
          <View
            key={index}
            style={{
              width: current ? CURRENT_DOT : DOT,
              height: DOT,
              borderRadius: radius.full,
              backgroundColor: current ? colors.inkPrimary : colors.inkDisabled,
            }}
            testID={current ? 'setup.stepCount.current' : undefined}
          />
        );
      })}
    </View>
  );
}

export function SetupTopBar({
  step,
  onBack,
  skip,
}: {
  step: number;
  onBack?: () => void;
  skip?: { label: string; onPress: () => void; disabled: boolean };
}) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  // Each platform's own back mark: an arrow on Android, a chevron on iOS.
  const backIcon = Platform.OS === 'android' ? 'arrow-left' : 'caret-left';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: spacing.tapMin,
        paddingHorizontal: BAR_INSET,
      }}
      testID="setup.topBar"
    >
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        {onBack ? (
          <TapTarget
            accessibilityRole="button"
            accessibilityLabel={t('finance.setup.back')}
            onPress={onBack}
            testID="setup.back"
          >
            <Icon name={backIcon} color={colors.inkPrimary} size={24} />
          </TapTarget>
        ) : null}
      </View>
      <ProgressDots step={step} />
      <View style={{ flex: 1, alignItems: 'flex-end' }} testID="setup.topBar.trailing">
        {skip ? (
          // Mirrors the back icon: a full 48dp target whose text sits flush on the
          // trailing edge, its right edge on the 16dp content margin (bar inset 4 + 12).
          <TapTarget
            accessibilityRole="button"
            accessibilityLabel={skip.label}
            onPress={skip.onPress}
            disabled={skip.disabled}
            testID="setup.skip"
            style={{ alignItems: 'flex-end', paddingLeft: spacing[4], paddingRight: SKIP_TRAILING_INSET }}
          >
            <Text style={[typography.label, { color: skip.disabled ? colors.inkDisabled : colors.inkPrimary }]}>
              {skip.label}
            </Text>
          </TapTarget>
        ) : null}
      </View>
    </View>
  );
}

export function SetupTitle({ children }: { children: string }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      // No lone word on the last line at large font sizes.
      textBreakStrategy="balanced"
      lineBreakStrategyIOS="standard"
      style={[
        typography.title,
        {
          color: colors.inkPrimary,
          // More space above a heading than below it.
          marginTop: spacing[5],
          marginBottom: spacing[4],
        },
      ]}
    >
      {children}
    </Text>
  );
}
