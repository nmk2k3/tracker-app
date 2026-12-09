// A one-level native picker: a page sheet on iOS (leading Cancel, or swipe down), a
// full-screen dialog on Android (leading close icon, or Back). Options come from data
// and are drawn as the notebook's ruled lines: glyph in a fixed column, name, code, and
// a check on the selected one, a hairline rule under every row. The list is a FlatList
// so it stays fast with many options; a search field, when the lists grow, goes in as
// its ListHeaderComponent filtering `options`.
import { FlatList, Modal, Platform, StatusBar, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TextButton } from './buttons';
import { Icon } from './icons';
import { TapTarget } from './tap-target';
import { useTheme } from './theme';

export type PickerOption<T extends string> = {
  value: T;
  /** A short mark set as bare type: a language code, a currency symbol. */
  glyph: string;
  name: string;
  /** Secondary text at the row's end, e.g. the ISO code. */
  detail?: string;
  accessibilityLabel: string;
};

const ROW_HEIGHT = 56;
/** The glyph column; a longer symbol shrinks to fit rather than pushing the name. */
export const PICKER_GLYPH_WIDTH = 56;
const GLYPH_MAX_SCALE = 1.3;

export function PickerSheet<T extends string>({
  visible,
  title,
  cancelLabel,
  closeLabel,
  options,
  selected,
  onSelect,
  onClose,
  testID,
  rowTestIDPrefix,
}: {
  visible: boolean;
  title: string;
  /** The iOS page sheet's leading text button. */
  cancelLabel: string;
  /** The accessibility label of the Android dialog's leading close icon. */
  closeLabel: string;
  options: readonly PickerOption<T>[];
  selected: T;
  /** Called with the picked value; the sheet then closes through `onClose`. */
  onSelect: (value: T) => void;
  onClose: () => void;
  testID: string;
  /** Row testIDs are `<prefix>.<value>`. */
  rowTestIDPrefix: string;
}) {
  const { scheme, colors, spacing, typography } = useTheme();
  const dismissID = `${testID}.cancel`;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      allowSwipeDismissal
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
      backdropColor={colors.surfaceRaised}
    >
      {/* The Android dialog has its own window, so it sets its own status bar content. */}
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={{ flex: 1, backgroundColor: colors.surfaceRaised }}
        testID={testID}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: ROW_HEIGHT,
            paddingHorizontal: spacing[1],
            gap: spacing[1],
          }}
        >
          {Platform.OS === 'ios' ? (
            <TextButton label={cancelLabel} onPress={onClose} tone="ink" testID={dismissID} />
          ) : (
            <TapTarget accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} testID={dismissID}>
              <Icon name="x" color={colors.inkPrimary} size={24} />
            </TapTarget>
          )}
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={[typography.title, { flex: 1, color: colors.inkPrimary }]}
          >
            {title}
          </Text>
        </View>
        <FlatList
          data={options}
          keyExtractor={(option) => option.value}
          accessibilityRole="radiogroup"
          accessibilityLabel={title}
          contentContainerStyle={{ paddingBottom: spacing[5] }}
          renderItem={({ item }) => {
            const isSelected = item.value === selected;
            return (
              <TapTarget
                accessibilityRole="radio"
                accessibilityLabel={item.accessibilityLabel}
                accessibilityState={{ checked: isSelected }}
                onPress={() => {
                  onSelect(item.value);
                  onClose();
                }}
                testID={`${rowTestIDPrefix}.${item.value}`}
                style={{
                  minHeight: ROW_HEIGHT,
                  flexDirection: 'row',
                  justifyContent: 'flex-start',
                  gap: spacing[3],
                  marginHorizontal: spacing.margin,
                  paddingVertical: spacing[2],
                  borderBottomWidth: 1,
                  borderBottomColor: colors.borderHairline,
                }}
              >
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  maxFontSizeMultiplier={GLYPH_MAX_SCALE}
                  style={[
                    typography.title,
                    { width: PICKER_GLYPH_WIDTH, textAlign: 'center', color: colors.inkPrimary },
                  ]}
                  testID={`${rowTestIDPrefix}.${item.value}.glyph`}
                >
                  {item.glyph}
                </Text>
                <Text numberOfLines={2} style={[typography.body, { flex: 1, color: colors.inkPrimary }]}>
                  {item.name}
                </Text>
                {item.detail ? (
                  <Text numberOfLines={1} style={[typography.label, { color: colors.inkSecondary }]}>
                    {item.detail}
                  </Text>
                ) : null}
                <View
                  style={{ width: 24, alignItems: 'center' }}
                  testID={isSelected ? `${rowTestIDPrefix}.${item.value}.check` : undefined}
                >
                  {isSelected ? <Icon name="check" color={colors.accent} /> : null}
                </View>
              </TapTarget>
            );
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}
