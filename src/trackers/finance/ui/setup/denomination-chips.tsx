// The setup signature move (surface brief): one horizontally scrolling row of the
// currency's notes, largest first, each adding its value to the amount, so the user
// counts the cash in their wallet note by note. Labels use the compact money format
// ("500k", "20"), each read aloud in full ("Thêm 500.000 đồng").
import { ScrollView, Text, View } from 'react-native';

import { DENOMINATIONS, formatMoneyFor, PLUS, type CurrencyCode } from '../../../../platform/format';
import { useT, type Language } from '../../../../platform/i18n';
import { TapTarget } from '../../../../ui/tap-target';
import { useTheme } from '../../../../ui/theme';

// DESIGN.md category-chip: a 40px pill inside the 48dp tap target.
const CHIP_HEIGHT = 40;

export function DenominationChips({
  language,
  currency,
  onAdd,
  disabled = false,
}: {
  language: Language;
  currency: CurrencyCode;
  onAdd: (minor: number) => void;
  disabled?: boolean;
}) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const context = { language, currency };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      // Bleeds to the screen edges so the row reads as scrollable.
      style={{ marginHorizontal: -spacing.margin, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: spacing.margin, gap: spacing[2] }}
      testID="setup.denominations"
    >
      {DENOMINATIONS[currency].map((minor) => (
        <TapTarget
          key={minor}
          accessibilityRole="button"
          accessibilityLabel={t('finance.setup.addDenomination', { amount: formatMoneyFor(minor, { variant: 'spoken' }, context) })}
          onPress={() => onAdd(minor)}
          disabled={disabled}
          testID={`setup.denomination.${minor}`}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              height: CHIP_HEIGHT,
              paddingHorizontal: spacing[4],
              borderRadius: radius.full,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              backgroundColor: colors.surfaceRaised,
            }}
          >
            <Text style={[typography.amount, { color: colors.inkSecondary }]}>{PLUS}</Text>
            <Text numberOfLines={1} style={[typography.amount, { color: disabled ? colors.inkDisabled : colors.inkPrimary }]}>
              {formatMoneyFor(minor, { variant: 'compact' }, context)}
            </Text>
          </View>
        </TapTarget>
      ))}
    </ScrollView>
  );
}
