// First launch, step 1 (surface brief, revision 2): every currency in CURRENCIES as a
// pill chip with its round flag and ISO code; the selected chip is filled ink with
// paper text (DESIGN.md date-chip selection). The row wraps when the list grows.
import { Text, View } from 'react-native';

import { CURRENCIES, type CurrencyCode } from '../../../../platform/format';
import { Flag } from '../../../../ui/flag';
import { TapTarget } from '../../../../ui/tap-target';
import { useTheme } from '../../../../ui/theme';

const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];
// DESIGN.md currency-chip: a 40px pill inside the 48dp tap target.
export const CHIP_HEIGHT = 40;
export const FLAG_SIZE = 20;

export function CurrencyChips({
  selected,
  onSelect,
  label,
  spokenName,
}: {
  selected: CurrencyCode;
  onSelect: (code: CurrencyCode) => void;
  /** The group's name: "Tiền tệ". */
  label: string;
  /** What a screen reader says for a chip: "Việt Nam đồng, VND". */
  spokenName: (code: CurrencyCode) => string;
}) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing[2] }}
      testID="setup.currencies"
    >
      {CURRENCY_CODES.map((code) => {
        const isSelected = code === selected;
        return (
          <TapTarget
            key={code}
            accessibilityRole="radio"
            accessibilityLabel={spokenName(code)}
            accessibilityState={{ checked: isSelected }}
            onPress={() => onSelect(code)}
            testID={`setup.currency.${code}`}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing[2],
                height: CHIP_HEIGHT,
                paddingLeft: spacing[2] + 2,
                paddingRight: spacing[4],
                borderRadius: radius.full,
                borderWidth: 1,
                borderColor: isSelected ? colors.inkPrimary : colors.borderHairline,
                backgroundColor: isSelected ? colors.inkPrimary : colors.surfaceRaised,
              }}
              testID={`setup.currency.${code}.chip`}
            >
              <Flag id={CURRENCIES[code].flag} size={FLAG_SIZE} testID={`setup.currency.${code}.flag`} />
              <Text style={[typography.label, { color: isSelected ? colors.surfaceBase : colors.inkPrimary }]}>
                {code}
              </Text>
            </View>
          </TapTarget>
        );
      })}
    </View>
  );
}
