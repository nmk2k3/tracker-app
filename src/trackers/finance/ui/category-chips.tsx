// DESIGN.md category-chip grid (UX-DR13, UX-DR14): 40px pills with an ink icon and the
// name. The sheet shows at most two rows: the top few categories in the query hook's order
// (by usage, `other` last), each row stretched edge to edge so the grid reads as an even
// block, and a last "Thêm" chip that opens the rest in the numpad's place
// (`CategoryPanel`), in two even columns under "Khoản chi" and "Khoản thu". One picked there
// that is not among the top few takes the last visible slot, so the selection is always
// on screen. Income chips carry a "+" (DESIGN.md keeps the income colour for amounts). Tapping the selected chip again clears it; `logEntry` then files the
// entry under "Khác".
import { ScrollView, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';

import { NBSP, PLUS } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { Icon, isIconName } from '../../../ui/icons';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';
import type { CategoryOption } from '../app/queries';

export const CHIP_HEIGHT = 40;

/** Phones at or below this width (or with large text) show fewer chips before "Thêm". */
export const NARROW_MAX_WIDTH = 360;
const LARGE_FONT_SCALE = 1.3;

/** How many categories sit on the sheet before "Thêm": what fits in two rows. */
export function visibleSlots(width: number, fontScale: number): number {
  return width > NARROW_MAX_WIDTH && fontScale <= LARGE_FONT_SCALE ? 5 : 3;
}

/**
 * The categories shown on the sheet: the first `slots` in rank order, or all of them when
 * one more chip would fit anyway. A selected category beyond them takes the last slot.
 */
export function visibleCategories<T extends { id: string }>(
  categories: readonly T[],
  slots: number,
  selectedId: string | null,
): { shown: T[]; hidden: T[] } {
  if (categories.length <= slots + 1) return { shown: [...categories], hidden: [] };
  const shown = categories.slice(0, slots);
  const selected = categories.find((category) => category.id === selectedId);
  if (selected && !shown.includes(selected)) shown[slots - 1] = selected;
  return { shown, hidden: categories.filter((category) => !shown.includes(category)) };
}

/** The split for this window: what sits on the sheet and what "Thêm" opens. */
export function useVisibleCategories<T extends { id: string }>(categories: readonly T[], selectedId: string | null) {
  const { width, fontScale } = useWindowDimensions();
  return visibleCategories(categories, visibleSlots(width, fontScale), selectedId);
}

// Shares its row's spare width, so every row ends at the margin.
const FILL_ROW: ViewStyle = { flexGrow: 1, alignItems: 'stretch' };
// Two even columns; a lone last chip stays one column wide instead of becoming a slab.
const HALF_COLUMN: ViewStyle = { flexGrow: 1, flexBasis: '40%', maxWidth: '50%', alignItems: 'stretch' };

function Chip({
  category,
  selected,
  onToggle,
  testIDPrefix,
  style = FILL_ROW,
}: {
  category: CategoryOption;
  selected: boolean;
  onToggle: (id: string) => void;
  testIDPrefix: string;
  style?: ViewStyle;
}) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const income = category.kind === 'income';
  const label = category.labelKey ? t(category.labelKey) : (category.label ?? '');
  const ink = selected ? colors.onAccent : colors.inkPrimary;
  const testID = `${testIDPrefix}.${category.key ?? category.id}`;
  return (
    <TapTarget
      accessibilityRole="togglebutton"
      accessibilityLabel={income ? t('finance.entry.incomeCategory', { name: label }) : label}
      accessibilityState={{ checked: selected }}
      onPress={() => onToggle(category.id)}
      style={style}
      testID={testID}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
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
        <Text numberOfLines={1} style={[typography.label, { color: ink, flexShrink: 1 }]}>
          {income ? `${PLUS}${NBSP}${label}` : label}
        </Text>
      </View>
    </TapTarget>
  );
}

export function CategoryChips({
  categories,
  selectedId,
  onToggle,
  expanded,
  onExpandedChange,
}: {
  categories: readonly CategoryOption[];
  selectedId: string | null;
  onToggle: (id: string) => void;
  /** Whether every category is open in the numpad's place. */
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
}) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const { shown, hidden } = useVisibleCategories(categories, selectedId);
  const more = hidden.length > 0;
  const moreLabel = t(expanded ? 'finance.entry.less' : 'finance.entry.more');

  return (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing[2], paddingHorizontal: spacing.margin }}
      accessibilityLabel={t('finance.entry.categories')}
      testID="entry.categories"
    >
      {shown.map((category) => (
        <Chip key={category.id} category={category} selected={category.id === selectedId} onToggle={onToggle} testIDPrefix="entry.category" />
      ))}
      {more ? (
        <TapTarget
          accessibilityRole="button"
          accessibilityLabel={moreLabel}
          accessibilityState={{ expanded }}
          onPress={() => onExpandedChange(!expanded)}
          style={FILL_ROW}
          testID="entry.categories.more"
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing[1],
              minHeight: CHIP_HEIGHT,
              paddingVertical: spacing[1],
              paddingHorizontal: spacing[4],
              borderRadius: radius.full,
              borderWidth: 1,
              // Dashed, so "more" never reads as one more category.
              borderStyle: 'dashed',
              borderColor: colors.inkDisabled,
            }}
          >
            <Text numberOfLines={1} style={[typography.label, { color: colors.inkSecondary, flexShrink: 1 }]}>
              {moreLabel}
            </Text>
            <Icon name={expanded ? 'caret-up' : 'caret-down'} color={colors.inkSecondary} size={16} />
          </View>
        </TapTarget>
      ) : null}
    </View>
  );
}

/**
 * The categories "Thêm" opens, in the numpad's place: expense ones under "Khoản chi",
 * income ones under "+ Khoản thu", in two even columns. Picking one closes it.
 */
export function CategoryPanel({
  categories,
  selectedId,
  onPick,
}: {
  categories: readonly CategoryOption[];
  selectedId: string | null;
  onPick: (id: string) => void;
}) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  const groups = [
    { kind: 'expense', title: t('finance.entry.expense'), items: categories.filter((category) => category.kind === 'expense') },
    { kind: 'income', title: `${PLUS}${NBSP}${t('finance.entry.income')}`, items: categories.filter((category) => category.kind === 'income') },
  ].filter((group) => group.items.length > 0);

  return (
    <ScrollView contentContainerStyle={{ gap: spacing[3], paddingBottom: spacing[2] }} testID="entry.panel">
      {groups.map((group) => (
        <View key={group.kind} style={{ gap: spacing[1] }} testID={`entry.panel.${group.kind}`}>
          <Text accessibilityRole="header" style={[typography.meta, { color: colors.inkSecondary }]}>
            {group.title}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing[2] }}>
            {group.items.map((category) => (
              <Chip
                key={category.id}
                category={category}
                selected={category.id === selectedId}
                onToggle={onPick}
                testIDPrefix="entry.panel.category"
                style={HALF_COLUMN}
              />
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
