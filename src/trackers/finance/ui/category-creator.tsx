// DESIGN.md category-editor, create only (UX-DR24; AD-10): opened from "Mới" on the entry
// sheet, in place of the chips and the numpad, so no second sheet stacks and the amount
// stays in view. The side is the sheet's Chi/Thu toggle (fixed once created). Top to
// bottom: a title with "Huỷ", the name field with the "Tạo" pill beside it (both stay
// above the keyboard), any error, then a 5-column grid of Phosphor glyphs with "tag"
// preselected and first (an income category's glyphs follow it), so a name alone is
// enough. `createCategory` commits at once; the sheet then selects the new category.
import { useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { useT } from '../../../platform/i18n';
import { PillButton, TextButton } from '../../../ui/buttons';
import { Icon, isIconName } from '../../../ui/icons';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';
import {
  CATEGORY_ICONS,
  CATEGORY_NAME_MAX_CHARS,
  createCategory,
  DEFAULT_NEW_CATEGORY_ICON,
  type CategoryIcon,
  type CategoryKind,
} from '../app/create-category';

const ICON_CELL = 48;
const COLUMNS = 5;
// Glyphs that read as money coming in, offered first for an income category.
const INCOME_GLYPHS: readonly CategoryIcon[] = ['briefcase', 'hand-coins', 'coins', 'piggy-bank', 'trend-up', 'gift'];

/** The grid order: the preselected glyph first, then this side's own glyphs, then the rest. */
export function iconOrder(kind: CategoryKind): CategoryIcon[] {
  const first: CategoryIcon[] = [DEFAULT_NEW_CATEGORY_ICON, ...(kind === 'income' ? INCOME_GLYPHS : [])];
  return [...first, ...CATEGORY_ICONS.filter((glyph) => !first.includes(glyph))];
}

export function CategoryCreator({
  kind,
  onCreated,
  onCancel,
}: {
  kind: CategoryKind;
  onCreated: (id: string) => void;
  onCancel: () => void;
}) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<CategoryIcon>(DEFAULT_NEW_CATEGORY_ICON);
  const [error, setError] = useState<string | null>(null);
  // A ref, not state, so a double tap on "Tạo" cannot create twice.
  const creating = useRef(false);
  const fill = colors[kind];

  const submit = () => {
    if (creating.current || name.trim() === '') return;
    creating.current = true;
    const result = createCategory({ label: name, kind, icon });
    if (!result.ok) {
      creating.current = false;
      setError(result.code);
      return;
    }
    onCreated(result.value.id);
  };

  return (
    <View style={{ flex: 1, paddingHorizontal: spacing.margin, gap: spacing[3] }} testID="entry.create">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={[typography.label, { color: colors.inkSecondary }]}>
          {t(kind === 'income' ? 'finance.entry.newIncomeCategory' : 'finance.entry.newExpenseCategory')}
        </Text>
        <TextButton label={t('finance.entry.cancel')} tone="ink" onPress={onCancel} testID="entry.create.cancel" />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
        <TextInput
          autoFocus
          value={name}
          onChangeText={(text) => {
            setName(text);
            setError(null);
          }}
          onSubmitEditing={submit}
          maxLength={CATEGORY_NAME_MAX_CHARS}
          placeholder={t('finance.entry.categoryName')}
          placeholderTextColor={colors.inkDisabled}
          accessibilityLabel={t('finance.entry.categoryName')}
          returnKeyType="done"
          submitBehavior="submit"
          style={[
            typography.body,
            {
              flex: 1,
              height: spacing.tapMin,
              paddingHorizontal: spacing[4],
              borderRadius: radius.full,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              backgroundColor: colors.surfaceRaised,
              color: colors.inkPrimary,
            },
          ]}
          testID="entry.create.name"
        />
        <PillButton
          label={t('finance.entry.create')}
          onPress={submit}
          disabled={name.trim() === ''}
          testID="entry.create.submit"
        />
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="assertive"
          accessibilityRole="alert"
          style={[typography.label, { color: colors.danger }]}
          testID="entry.create.error"
        >
          {t(error)}
        </Text>
      ) : null}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing[1] }}
        accessibilityRole="radiogroup"
        accessibilityLabel={t('finance.entry.categoryIcon')}
        testID="entry.create.icons"
      >
        {iconOrder(kind).map((glyph) => {
          const selected = glyph === icon;
          return (
            <View key={glyph} style={{ width: `${100 / COLUMNS}%`, alignItems: 'center' }}>
              <TapTarget
                accessibilityRole="radio"
                accessibilityLabel={t(`finance.icon.${glyph}`)}
                accessibilityState={{ checked: selected }}
                onPress={() => setIcon(glyph)}
                style={{
                  width: ICON_CELL,
                  height: ICON_CELL,
                  borderRadius: radius.full,
                  backgroundColor: selected ? fill : 'transparent',
                }}
                testID={`entry.create.icon.${glyph}`}
              >
                {isIconName(glyph) ? (
                  <Icon name={glyph} color={selected ? colors.onAccent : colors.inkSecondary} size={22} />
                ) : null}
              </TapTarget>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
