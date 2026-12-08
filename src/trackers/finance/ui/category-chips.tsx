// DESIGN.md category-chip grid (UX-DR13, UX-DR14): 40px pills with an ink icon and the
// name, for one side at a time (the sheet's Chi/Thu toggle picks it). The sheet shows at
// most two rows: the top few categories in the query hook's order (by usage, `other`
// last), each row stretched edge to edge so the grid reads as an even block, then a
// dashed chip: "Thêm" when more categories wait behind it, which opens them in the
// numpad's place (`CategoryPanel`, two even columns ending with "Mới"), or "Mới" itself
// when every category is already on the sheet. A category picked in the panel that is
// not among the top few takes the last visible slot, so the selection is always on
// screen. The selected chip fills with its side's colour. Tapping it again clears it.
import type { ReactNode } from 'react';
import { ScrollView, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';

import { useT } from '../../../platform/i18n';
import { Icon, isIconName, type IconName } from '../../../ui/icons';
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
 * The categories shown on the sheet: all of them when they fit in `slots`, else the first
 * `slots` in rank order. A selected category beyond them takes the last slot.
 */
export function visibleCategories<T extends { id: string }>(
  categories: readonly T[],
  slots: number,
  selectedId: string | null,
): { shown: T[]; hidden: T[] } {
  if (categories.length <= slots) return { shown: [...categories], hidden: [] };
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
// Keeps its own width: "Mới" can wrap onto a row alone, and must not become a slab there.
const COMPACT: ViewStyle = { flexGrow: 0, alignItems: 'stretch' };

function ChipFrame({ selected, fill, dashed, testID, children }: { selected: boolean; fill: string; dashed?: boolean; testID?: string; children: ReactNode }) {
  const { colors, radius, spacing } = useTheme();
  return (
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
        // Dashed, so "Thêm" and "Mới" never read as one more category.
        borderStyle: dashed ? 'dashed' : 'solid',
        borderColor: selected ? fill : dashed ? colors.inkDisabled : colors.borderHairline,
        backgroundColor: selected ? fill : dashed ? 'transparent' : colors.surfaceRaised,
      }}
      testID={testID}
    >
      {children}
    </View>
  );
}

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
  const { colors, typography } = useTheme();
  const label = category.labelKey ? t(category.labelKey) : (category.label ?? '');
  const testID = `${testIDPrefix}.${category.key ?? category.id}`;
  return (
    <TapTarget
      accessibilityRole="togglebutton"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={() => onToggle(category.id)}
      style={style}
      testID={testID}
    >
      <ChipFrame selected={selected} fill={colors[category.kind]} testID={`${testID}.chip`}>
        <Icon name={isIconName(category.icon) ? category.icon : 'dots-three'} color={selected ? colors.onAccent : colors.inkSecondary} size={18} />
        <Text numberOfLines={1} style={[typography.label, { color: selected ? colors.onAccent : colors.inkPrimary, flexShrink: 1 }]}>
          {label}
        </Text>
      </ChipFrame>
    </TapTarget>
  );
}

/** A dashed action chip: "Thêm"/"Thu gọn" with a caret after, or "Mới" with a plus before. */
function ActionChip({
  label,
  icon,
  onPress,
  expanded,
  style = FILL_ROW,
  testID,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
  expanded?: boolean;
  style?: ViewStyle;
  testID: string;
}) {
  const { colors, typography } = useTheme();
  const glyph = <Icon name={icon} color={colors.inkSecondary} size={16} />;
  return (
    <TapTarget
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      style={style}
      testID={testID}
    >
      <ChipFrame selected={false} fill={colors.accent} dashed>
        {icon === 'plus' ? glyph : null}
        <Text numberOfLines={1} style={[typography.label, { color: colors.inkSecondary, flexShrink: 1 }]}>
          {label}
        </Text>
        {icon === 'plus' ? null : glyph}
      </ChipFrame>
    </TapTarget>
  );
}

export function CategoryChips({
  categories,
  selectedId,
  onToggle,
  panelOpen,
  onMore,
  onNew,
}: {
  /** One side's active categories, in chip order. */
  categories: readonly CategoryOption[];
  selectedId: string | null;
  onToggle: (id: string) => void;
  /** Whether the rest are open in the numpad's place. */
  panelOpen: boolean;
  onMore: () => void;
  onNew: () => void;
}) {
  const t = useT();
  const { spacing } = useTheme();
  const { shown, hidden } = useVisibleCategories(categories, selectedId);

  return (
    <View
      // Two rows' height even when one side has fewer chips, so switching Chi/Thu never
      // resizes the sheet.
      style={{ flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', columnGap: spacing[2], minHeight: 2 * spacing.tapMin, paddingHorizontal: spacing.margin }}
      accessibilityLabel={t('finance.entry.categories')}
      testID="entry.categories"
    >
      {shown.map((category) => (
        <Chip key={category.id} category={category} selected={category.id === selectedId} onToggle={onToggle} testIDPrefix="entry.category" />
      ))}
      {hidden.length > 0 ? (
        <ActionChip
          label={t(panelOpen ? 'finance.entry.less' : 'finance.entry.more')}
          icon={panelOpen ? 'caret-up' : 'caret-down'}
          expanded={panelOpen}
          onPress={onMore}
          testID="entry.categories.more"
        />
      ) : (
        <ActionChip label={t('finance.entry.newCategory')} icon="plus" onPress={onNew} style={COMPACT} testID="entry.categories.new" />
      )}
    </View>
  );
}

/**
 * The categories "Thêm" opens, in the numpad's place, in two even columns, ending with
 * "Mới" to create one. Picking one closes it.
 */
export function CategoryPanel({
  categories,
  selectedId,
  onPick,
  onNew,
}: {
  categories: readonly CategoryOption[];
  selectedId: string | null;
  onPick: (id: string) => void;
  onNew: () => void;
}) {
  const t = useT();
  const { spacing } = useTheme();
  return (
    <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing[2], paddingBottom: spacing[2] }} testID="entry.panel">
      {categories.map((category) => (
        <Chip
          key={category.id}
          category={category}
          selected={category.id === selectedId}
          onToggle={onPick}
          testIDPrefix="entry.panel.category"
          style={HALF_COLUMN}
        />
      ))}
      <ActionChip label={t('finance.entry.newCategory')} icon="plus" onPress={onNew} style={HALF_COLUMN} testID="entry.panel.new" />
    </ScrollView>
  );
}
