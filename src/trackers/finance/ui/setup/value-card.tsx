// A setup value card (surface brief): the current choice as a large glyph (a language
// code or currency symbol, at amount-display scale) beside its label and name, with a
// quiet "Đổi ›" affordance. The whole card is one TapTarget that opens a picker sheet.
// The glyph is its own single-line element, centred in a fixed-width column shared by
// both cards so "EN" and "₫" sit on one optical axis; a longer symbol ("US$") shrinks
// to fit the column instead of wrapping. The name wraps to at most two lines.
import { Text, View } from 'react-native';

import { useT } from '../../../../platform/i18n';
import { Icon } from '../../../../ui/icons';
import { TapTarget } from '../../../../ui/tap-target';
import { useTheme } from '../../../../ui/theme';

const GLYPH_WIDTH = 72;
// Large enough to read as the hero of the card, capped so that at 200 % font scale on
// a 320dp screen the name column keeps room; the name itself scales without a cap.
const GLYPH_MAX_SCALE = 1.4;

export function ValueCard({
  label,
  glyph,
  name,
  accessibilityLabel,
  onPress,
  testID,
}: {
  label: string;
  glyph: string;
  name: string;
  accessibilityLabel: string;
  onPress: () => void;
  testID: string;
}) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <TapTarget
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={t('finance.setup.changeHint')}
      onPress={onPress}
      testID={testID}
      style={{
        flexDirection: 'row',
        justifyContent: 'flex-start',
        gap: spacing[3],
        padding: spacing[4],
        borderWidth: 1,
        borderColor: colors.borderHairline,
        borderRadius: radius.md,
        backgroundColor: colors.surfaceRaised,
      }}
    >
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        maxFontSizeMultiplier={GLYPH_MAX_SCALE}
        style={[typography.amountDisplay, { width: GLYPH_WIDTH, flexShrink: 0, textAlign: 'center', color: colors.inkPrimary }]}
        testID={`${testID}.glyph`}
      >
        {glyph}
      </Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[typography.meta, { color: colors.inkSecondary }]}>
          {label}
        </Text>
        <Text numberOfLines={2} style={[typography.body, { color: colors.inkPrimary }]} testID={`${testID}.name`}>
          {name}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[1], flexShrink: 0 }}>
        <Text style={[typography.label, { color: colors.inkSecondary }]}>{t('finance.setup.change')}</Text>
        <Icon name="caret-right" color={colors.inkSecondary} size={14} />
      </View>
    </TapTarget>
  );
}
