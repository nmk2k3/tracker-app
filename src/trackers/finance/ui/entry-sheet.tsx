// DESIGN.md entry-sheet (CAP-1; UX-DR8, DR9, DR13–15, DR34): the three-tap path. Top to
// bottom: the amount at display scale (screen-reader focus starts here) with its side
// under it, the category chips in at most two rows, the `keys` numpad, and a footer with
// any error on the left and the "Lưu" pill on the right (a compact action, not a
// full-width slab). The side follows the category (AD-3): with no category or an expense
// one the amount reads "−₫25.000" in the expense colour over "Khoản chi", with an income
// one "+₫25.000" in the income colour over "Khoản thu", so the sign, the word and the
// colour all say it. "Thêm" opens the remaining categories
// in the numpad's place, at the numpad's height, so the sheet never changes size; picking
// one, tapping "Thu gọn" or Android Back returns to the numpad. Date chips, the
// wallet selector, the note field and "+ Mới" arrive in later stories; with one wallet
// the selector stays hidden and the entry goes to the default wallet (AD-9).
// Save writes through `logEntry` (which files a missing category under "Khác"), then
// fires a light haptic, shows the "Đã lưu" toast and closes. A failed write keeps the
// input and shows the message inline.
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, BackHandler, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  appCurrencyCode,
  bufferToDisplay,
  CURRENCIES,
  EMPTY_BUFFER,
  formatMoneyFor,
  MINUS,
  PLUS,
  parseMoney,
  pressNumpadKey,
  type NumpadKey,
} from '../../../platform/format';
import { currentLanguage, useT } from '../../../platform/i18n';
import { PillButton } from '../../../ui/buttons';
import { lightImpact } from '../../../ui/haptics';
import { showToast } from '../../../ui/toast';
import { useTheme } from '../../../ui/theme';
import { useAfterFirstFrame } from '../../../ui/use-after-first-frame';
import { logEntry } from '../app/log-entry';
import { useEntrySheetData } from '../app/queries';
import { CategoryChips, CategoryPanel, useVisibleCategories } from './category-chips';
import { Numpad } from './numpad';

export function EntrySheet({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { loaded, categories, defaultWallet } = useEntrySheetData();
  const [buffer, setBuffer] = useState(EMPTY_BUFFER);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  // A ref, not state, so a second tap in the same frame cannot log twice.
  const saving = useRef(false);
  const amountRef = useRef<ComponentRef<typeof Text>>(null);

  const language = currentLanguage();
  const currency = appCurrencyCode();
  const { exponent } = CURRENCIES[currency];
  const amount = parseMoney(buffer, exponent);
  const context = { language, currency };
  const spoken = formatMoneyFor(amount ?? 0, { variant: 'spoken' }, context);
  const canSave = loaded && amount !== null && defaultWallet !== null;
  // No category files under "Khác", an expense (AD-10).
  const income = categories.find((category) => category.id === categoryId)?.kind === 'income';
  const kindLabel = t(income ? 'finance.entry.income' : 'finance.entry.expense');
  const sign = income ? PLUS : MINUS;
  const { hidden } = useVisibleCategories(categories, categoryId);

  // Android Back closes the category panel before it closes the sheet.
  useEffect(() => {
    if (!expanded) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setExpanded(false);
      return true;
    });
    return () => subscription.remove();
  }, [expanded]);

  // Screen-reader focus starts on the amount (UX-DR8), once the sheet is on screen, so
  // the screen reader's own focus on the new screen does not take it back.
  const presented = useAfterFirstFrame();
  useEffect(() => {
    if (presented && amountRef.current) AccessibilityInfo.sendAccessibilityEvent(amountRef.current, 'focus');
  }, [presented]);

  const press = (key: NumpadKey) => {
    setError(null);
    setBuffer((current) => pressNumpadKey(current, key, exponent));
  };

  const toggleCategory = (id: string) => {
    setError(null);
    // A light tick when a chip is picked, not when it is cleared.
    if (categoryId !== id) lightImpact();
    setCategoryId(categoryId === id ? null : id);
    setExpanded(false);
  };

  const pickCategory = (id: string) => {
    setError(null);
    if (categoryId !== id) lightImpact();
    setCategoryId(id);
    setExpanded(false);
  };

  const save = () => {
    if (saving.current || amount === null || defaultWallet === null) return;
    saving.current = true;
    const result = logEntry({ amount, walletId: defaultWallet.id, categoryId });
    if (!result.ok) {
      saving.current = false;
      setError(result.code);
      return;
    }
    lightImpact();
    showToast(t('finance.entry.saved'));
    onSaved();
  };

  return (
    <View style={{ paddingTop: Platform.OS === 'android' ? spacing[2] : spacing[5], paddingBottom: insets.bottom + spacing[4], gap: spacing[4] }} testID="entry.sheet">
      {/* iOS draws the native grabber; Android's form sheet has none, so the sheet draws its
          own handle, the only visible hint that it swipes down. Decorative. */}
      {Platform.OS === 'android' ? (
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={{ alignSelf: 'center', width: 32, height: 4, borderRadius: radius.full, backgroundColor: colors.borderHairline }}
          testID="entry.handle"
        />
      ) : null}
      <Text
        ref={amountRef}
        accessibilityLabel={t('finance.entry.amountSpoken', { kind: kindLabel, amount: spoken })}
        accessibilityLiveRegion="polite"
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[
          typography.amountDisplay,
          {
            color: amount === null ? colors.inkSecondary : income ? colors.income : colors.expense,
            textAlign: 'center',
            paddingHorizontal: spacing.margin,
          },
        ]}
        testID="entry.amount"
      >
        {amount === null ? '' : sign}
        {bufferToDisplay(buffer, context)}
      </Text>
      {/* Read as part of the amount's label, so hidden from assistive tech here. */}
      <Text
        accessible={false}
        importantForAccessibility="no"
        style={[typography.label, { color: colors.inkSecondary, textAlign: 'center', marginTop: -spacing[3] }]}
        testID="entry.kind"
      >
        {kindLabel}
      </Text>
      <CategoryChips categories={categories} selectedId={categoryId} onToggle={toggleCategory} expanded={expanded} onExpandedChange={setExpanded} />
      <View style={{ paddingHorizontal: spacing.margin, gap: spacing[3] }}>
        <View>
          <View
            pointerEvents={expanded ? 'none' : 'auto'}
            importantForAccessibility={expanded ? 'no-hide-descendants' : 'auto'}
            accessibilityElementsHidden={expanded}
            style={{ opacity: expanded ? 0 : 1 }}
          >
            <Numpad exponent={exponent} language={language} onKey={press} testIDPrefix="entry.numpad" />
          </View>
          {expanded ? (
            <View style={StyleSheet.absoluteFill}>
              <CategoryPanel categories={hidden} selectedId={categoryId} onPick={pickCategory} />
            </View>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }} testID="entry.footer">
          <View style={{ flex: 1 }}>
            {error ? (
              <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={[typography.label, { color: colors.danger }]} testID="entry.error">
                {t(error)}
              </Text>
            ) : null}
          </View>
          <PillButton label={t('finance.entry.save')} icon="check" onPress={save} disabled={!canSave} testID="entry.save" />
        </View>
      </View>
    </View>
  );
}
