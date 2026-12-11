// DESIGN.md entry-sheet (CAP-1; UX-DR8, DR9, DR13–15, DR24, DR34): the three-tap path.
// Top to bottom: the Chi/Thu toggle, the amount at display scale (screen-reader focus
// starts here) in its side's colour, the date-chip row, a hairline, the category chips of that side in at most two rows,
// the `keys` numpad, and a footer with any message on the left and the "Lưu" pill on the
// right (a compact action, not a full-width slab).
// The side is chosen on the toggle and the chips follow it, so an entry's kind and its
// category always agree (AD-3); switching sides clears the category. An entry with no
// category is filed under its side's "Khác" (AD-10), so Save never waits for one.
// "Thêm" opens the side's remaining categories in the numpad's place, at the numpad's
// height, flowing on in the same rows right after "Thu gọn", so the sheet never changes
// size; "Mới", at the end of them, opens the category creator over the chips and the numpad.
// Picking a category, "Thu gọn", "Huỷ" or Android Back returns to the numpad.
// The date chips read and write the sticky date (CAP-2, AD-7): a selection is written at
// once, so the next entries keep it until it changes. "Lịch" opens the inline month
// picker in the block's place at the block's height, like the creator; picking a day,
// "Lịch" again or Android Back closes it. Switching sides keeps the date.
// The wallet selector and the note field arrive in later stories; with one wallet the
// selector stays hidden and the entry goes to the default wallet (AD-9).
// Save writes through `logEntry`, then fires a light haptic, shows the "Đã lưu" toast
// and closes. A failed write keeps the input and shows the message inline.
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, BackHandler, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  appCurrencyCode,
  bufferToDisplay,
  CURRENCIES,
  EMPTY_BUFFER,
  formatMoneyFor,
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
import { today } from '../app/calendar';
import type { CategoryKind } from '../app/create-category';
import { logEntry } from '../app/log-entry';
import { useEntrySheetData } from '../app/queries';
import { CategoryChips, useVisibleCategories } from './category-chips';
import { CategoryCreator } from './category-creator';
import { DateChips } from './date-chips';
import { DatePickerInline } from './date-picker-inline';
import { KindToggle } from './kind-toggle';
import { Numpad } from './numpad';
import { useStickyDate } from './sticky-date';

type Mode = 'numpad' | 'panel' | 'create' | 'date';

/** A layer that keeps its place in the layout (so the sheet keeps its height) but is out of sight and reach. */
const away = (hidden: boolean) =>
  ({
    pointerEvents: hidden ? 'none' : 'auto',
    importantForAccessibility: hidden ? 'no-hide-descendants' : 'auto',
    accessibilityElementsHidden: hidden,
    style: { opacity: hidden ? 0 : 1 },
  }) as const;

export function EntrySheet({ onSaved }: { onSaved: () => void }) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { loaded, categories, defaultWallet } = useEntrySheetData();
  const [buffer, setBuffer] = useState(EMPTY_BUFFER);
  const [kind, setKind] = useState<CategoryKind>('expense');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('numpad');
  const date = useStickyDate((state) => state.date);
  const selectDate = useStickyDate((state) => state.select);
  // Where "Huỷ" or Back returns from the creator: the panel when it was opened from there.
  const [createFrom, setCreateFrom] = useState<Mode>('numpad');
  // Where closing the picker returns: the panel when it was opened from there.
  const [dateFrom, setDateFrom] = useState<Mode>('numpad');
  // The chips + numpad block's height with the panel closed: held while it is open.
  const [blockHeight, setBlockHeight] = useState<number | null>(null);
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
  const kindLabel = t(`finance.entry.${kind}`);
  const day = today();
  const sideCategories = useMemo(() => categories.filter((category) => category.kind === kind), [categories, kind]);
  const { hidden } = useVisibleCategories(sideCategories, categoryId);

  // Android Back closes the panel, the picker or the creator before it closes the sheet.
  useEffect(() => {
    if (mode === 'numpad') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setMode(mode === 'create' ? createFrom : mode === 'date' ? dateFrom : 'numpad');
      return true;
    });
    return () => subscription.remove();
  }, [mode, createFrom, dateFrom]);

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

  const switchKind = (next: CategoryKind) => {
    if (next === kind) return;
    setError(null);
    setKind(next);
    setCategoryId(null);
    // The panel lists the hidden chips of one side; the other side starts on the numpad.
    setMode('numpad');
  };

  const select = (id: string | null) => {
    setError(null);
    // A light tick when a category is picked, not when it is cleared.
    if (id !== null && id !== categoryId) lightImpact();
    setCategoryId(id);
    setMode('numpad');
  };

  const pickDate = (next: string) => {
    setError(null);
    selectDate(next);
    if (mode === 'date') setMode(dateFrom);
  };

  const toggleCalendar = () => {
    if (mode === 'date') {
      setMode(dateFrom);
      return;
    }
    setDateFrom(mode === 'panel' ? 'panel' : 'numpad');
    setMode('date');
  };

  const openCreator = () => {
    setCreateFrom(mode === 'panel' ? 'panel' : 'numpad');
    setMode('create');
  };

  const save = () => {
    if (saving.current || !canSave || amount === null || defaultWallet === null) return;
    saving.current = true;
    const result = logEntry({ amount, walletId: defaultWallet.id, categoryId, kind, occurredOn: date });
    if (!result.ok) {
      saving.current = false;
      setError(result.code);
      return;
    }
    lightImpact();
    showToast(t('finance.entry.saved'));
    onSaved();
  };

  const open = mode === 'panel';
  const chips = (
    <CategoryChips
      categories={sideCategories}
      selectedId={categoryId}
      onToggle={(id) => select(id === categoryId ? null : id)}
      panelOpen={open}
      onMore={() => setMode(open ? 'numpad' : 'panel')}
      rest={open ? { categories: hidden, onPick: select, onNew: openCreator } : undefined}
    />
  );

  return (
    <View
      style={{
        paddingTop: Platform.OS === 'android' ? spacing[2] : spacing[5],
        paddingBottom: insets.bottom + spacing[4],
        gap: spacing[4],
      }}
      testID="entry.sheet"
    >
      {/* iOS draws the native grabber; Android's form sheet has none, so the sheet draws its
          own handle, the only visible hint that it swipes down. Decorative. */}
      {Platform.OS === 'android' ? (
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={{
            alignSelf: 'center',
            width: 32,
            height: 4,
            borderRadius: radius.full,
            backgroundColor: colors.borderHairline,
          }}
          testID="entry.handle"
        />
      ) : null}
      <KindToggle kind={kind} onChange={switchKind} />
      <Text
        ref={amountRef}
        accessibilityLabel={t('finance.entry.amountSpoken', { kind: kindLabel, amount: spoken })}
        accessibilityLiveRegion="polite"
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[
          typography.amountDisplay,
          {
            color: amount === null ? colors.inkSecondary : colors[kind],
            textAlign: 'center',
            paddingHorizontal: spacing.margin,
          },
        ]}
        testID="entry.amount"
      >
        {bufferToDisplay(buffer, context)}
      </Text>
      {/* Visible but inert while the creator is open, so its draft cannot be lost to the picker. */}
      <View
        pointerEvents={mode === 'create' ? 'none' : 'auto'}
        importantForAccessibility={mode === 'create' ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={mode === 'create'}
        testID="entry.dateRow"
      >
        <DateChips
          date={date}
          today={day}
          pickerOpen={mode === 'date'}
          onSelect={pickDate}
          onToggleCalendar={toggleCalendar}
        />
      </View>
      {/* A hairline between "when" (the date chips) and "what" (the categories), two rows of
          pills that would otherwise read as one group. Fixed, so the sheet never resizes. */}
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={{
          height: StyleSheet.hairlineWidth,
          marginHorizontal: spacing.margin,
          backgroundColor: colors.borderHairline,
        }}
        testID="entry.dateDivider"
      />
      <View>
        <View {...away(mode === 'create' || mode === 'date')}>
          <View
            style={open && blockHeight !== null ? { height: blockHeight } : undefined}
            onLayout={(event) => {
              if (!open) setBlockHeight(event.nativeEvent.layout.height);
            }}
            testID="entry.block"
          >
            {open ? (
              // The rest flow on after "Thu gọn" in the same rows, scrolling within the
              // numpad's height so the sheet never changes size.
              <ScrollView contentContainerStyle={{ paddingBottom: spacing[2] }} testID="entry.panel">
                {chips}
              </ScrollView>
            ) : (
              chips
            )}
            {/* Out of the flow while open (the block holds its height), still mounted underneath. */}
            <View
              style={[
                open ? [StyleSheet.absoluteFill, { top: undefined }] : { marginTop: spacing[4] },
                { paddingHorizontal: spacing.margin },
              ]}
            >
              <View {...away(open)}>
                <Numpad exponent={exponent} language={language} onKey={press} testIDPrefix="entry.numpad" />
              </View>
            </View>
          </View>
        </View>
        {mode === 'date' ? (
          // In the block's place at its height: the block stays laid out underneath.
          <View style={StyleSheet.absoluteFill} testID="entry.datePicker.frame">
            <DatePickerInline selected={date} today={day} onPick={pickDate} />
          </View>
        ) : null}
        {mode === 'create' ? (
          <View style={StyleSheet.absoluteFill}>
            <CategoryCreator kind={kind} onCreated={select} onCancel={() => setMode(createFrom)} />
          </View>
        ) : null}
      </View>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3], paddingHorizontal: spacing.margin }}
        testID="entry.footer"
      >
        <View style={{ flex: 1 }}>
          {error ? (
            <Text
              accessibilityLiveRegion="assertive"
              accessibilityRole="alert"
              style={[typography.label, { color: colors.danger }]}
              testID="entry.error"
            >
              {t(error)}
            </Text>
          ) : null}
        </View>
        <PillButton
          label={t('finance.entry.save')}
          icon="check"
          onPress={save}
          disabled={!canSave}
          testID="entry.save"
        />
      </View>
    </View>
  );
}
