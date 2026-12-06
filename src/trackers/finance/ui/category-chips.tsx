// DESIGN.md category-chip grid (UX-DR13, UX-DR14): 40px pills with an ink icon and the
// name. On most phones they wrap onto as many rows as they need, in the query hook's
// order (expense, then income, by usage; `other` last). On a phone ≤ 360dp wide they sit
// in two rows that scroll sideways (EXPERIENCE.md, UX-DR34), so the sheet keeps its height
// and the numpad stays in the thumb zone; there the chips are dealt to the rows by rank
// (1st to row 1, 2nd to row 2, …) so the most used ones are the ones on screen. Income
// chips carry a "+" so colour is never the only signal. Tapping the selected chip again
// clears it; `logEntry` then files the entry under "Khác".
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { NBSP, PLUS } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { Icon, isIconName } from '../../../ui/icons';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';
import type { CategoryOption } from '../app/queries';

export const CHIP_HEIGHT = 40;

/** Phones at or below this width scroll the chips sideways in two rows (UX-DR34). */
export const NARROW_MAX_WIDTH = 360;

/** Deals items to two rows by rank: even positions to row 1, odd ones to row 2. */
export function dealIntoRows<T>(items: readonly T[]): [T[], T[]] {
  return [items.filter((_, index) => index % 2 === 0), items.filter((_, index) => index % 2 === 1)];
}

export function CategoryChips({
  categories,
  selectedId,
  onToggle,
}: {
  categories: readonly CategoryOption[];
  selectedId: string | null;
  onToggle: (id: string) => void;
}) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const { width } = useWindowDimensions();
  const name = (category: CategoryOption) => (category.labelKey ? t(category.labelKey) : (category.label ?? ''));

  const chip = (category: CategoryOption) => {
    const selected = category.id === selectedId;
    const income = category.kind === 'income';
    const label = name(category);
    const ink = selected ? colors.onAccent : colors.inkPrimary;
    const testID = `entry.category.${category.key ?? category.id}`;
    return (
      <TapTarget
        key={category.id}
        accessibilityRole="togglebutton"
        accessibilityLabel={income ? t('finance.entry.incomeCategory', { name: label }) : label}
        accessibilityState={{ checked: selected }}
        onPress={() => onToggle(category.id)}
        testID={testID}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing[2],
            // At least 40px; grows with the OS font size instead of clipping the name.
            minHeight: CHIP_HEIGHT,
            paddingVertical: spacing[1],
            paddingLeft: spacing[3],
            paddingRight: spacing[4],
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: selected ? colors.accent : colors.borderHairline,
            backgroundColor: selected ? colors.accent : colors.surfaceRaised,
          }}
          testID={`${testID}.chip`}
        >
          <Icon name={isIconName(category.icon) ? category.icon : 'dots-three'} color={selected ? colors.onAccent : colors.inkSecondary} size={18} />
          <Text numberOfLines={1} style={[typography.label, { color: ink }]}>
            {income ? `${PLUS}${NBSP}${label}` : label}
          </Text>
        </View>
      </TapTarget>
    );
  };

  if (width > NARROW_MAX_WIDTH) {
    return (
      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing[2], paddingHorizontal: spacing.margin }}
        accessibilityLabel={t('finance.entry.categories')}
        testID="entry.categories"
      >
        {categories.map(chip)}
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // The sheet's side margin scrolls with the chips, so the first and last chips align
      // with the amount and the numpad.
      contentContainerStyle={{ paddingHorizontal: spacing.margin }}
      accessibilityLabel={t('finance.entry.categories')}
      testID="entry.categories"
    >
      <View>
        {dealIntoRows(categories).map((row, index) => (
          <View key={index} style={{ flexDirection: 'row', gap: spacing[2] }} testID={`entry.categories.row${index + 1}`}>
            {row.map(chip)}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
