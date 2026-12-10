// DESIGN.md date-chip row (CAP-2, AD-7): "Hôm nay · Hôm qua · Hôm kia · Lịch", four 32px
// pills sharing one fixed row edge to edge, so nothing reflows when the selection or a
// label changes. The selected chip fills with ink and paper text. "Lịch" opens the inline
// picker; once a day other than the first three is picked, it shows that day (`formatDate`
// short) and stays selected. Days the entry command would reject (before the wallet's
// start date, or after today) are disabled, not left to fail on save.
// Labels never wrap or truncate: when the longest one does not fit its chip (large text,
// English on a narrow phone), every label shrinks by the same factor, measured off screen,
// so the four chips keep one type size and picking a day never changes the others. With a
// larger OS text size the labels never get smaller than at the default size: below that
// they wrap onto two lines instead, in chips made two lines tall whichever is selected.
import { useState, type ReactNode } from 'react';
import { PixelRatio, Text, View } from 'react-native';

import { formatDate } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { Icon } from '../../../ui/icons';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';
import { addDays } from '../app/calendar';

export const DATE_CHIP_HEIGHT = 32;
// Enough that a label never runs into the pill's rounded ends; a label that does not fit
// shrinks (or, with large text, wraps) instead of eating this inset.
const CHIP_PADDING = 8;
const CALENDAR_ICON = 16;
/**
 * Day 28 of every month of a fixed year: picked-day labels measured up front, so the shared
 * scale depends only on the language and the chip width, never on the day picked.
 */
const SAMPLE_DAYS = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}-28`);

/**
 * How the chip labels are drawn: one line at `scale`, or, when a larger OS text size would
 * have to shrink them below their default size (`1 / fontScale`), two lines at that size.
 */
export function chipLabelFit(scale: number, fontScale: number): { scale: number; lines: 1 | 2 } {
  const floor = fontScale > 1 ? 1 / fontScale : 0;
  return scale >= floor ? { scale, lines: 1 } : { scale: floor, lines: 2 };
}

/**
 * The one factor (≤ 1) every label is drawn at so each fits its chip's text width: the
 * smallest `room / natural width` over the labels. 1 until both have been measured.
 */
export function sharedLabelScale(rooms: readonly number[], widths: readonly number[]): number {
  let scale = 1;
  widths.forEach((width, index) => {
    const room = rooms[index];
    if (width > 0 && room > 0) scale = Math.min(scale, room / width);
  });
  return scale;
}

const QUICK = [
  { key: 'today', offset: 0 },
  { key: 'yesterday', offset: -1 },
  { key: 'dayBefore', offset: -2 },
] as const;

/** Whether a day can take a new entry: from the wallet's start date through today. */
export function isSelectableDay(date: string, minDate: string, today: string): boolean {
  return date >= minDate && date <= today;
}

/** The day each quick chip stands for, given today. */
export function quickDays(today: string): { key: (typeof QUICK)[number]['key']; date: string }[] {
  return QUICK.map(({ key, offset }) => ({ key, date: addDays(today, offset) }));
}

function ChipFace({
  selected,
  disabled,
  open = false,
  minHeight,
  testID,
  children,
}: {
  selected: boolean;
  disabled: boolean;
  /** "Lịch" while its picker is open: an ink outline at the same width, so nothing moves. */
  open?: boolean;
  minHeight: number;
  testID: string;
  children: ReactNode;
}) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      style={{
        alignSelf: 'stretch',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing[1],
        minHeight,
        paddingHorizontal: CHIP_PADDING,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: selected || open ? colors.inkPrimary : colors.borderHairline,
        backgroundColor: selected ? colors.inkPrimary : disabled ? 'transparent' : colors.surfaceRaised,
      }}
      testID={testID}
    >
      {children}
    </View>
  );
}

export function DateChips({
  date,
  today,
  minDate,
  pickerOpen,
  onSelect,
  onToggleCalendar,
}: {
  /** The sticky date. */
  date: string;
  today: string;
  /** The default wallet's start date: no earlier day is selectable. */
  minDate: string;
  pickerOpen: boolean;
  onSelect: (date: string) => void;
  onToggleCalendar: () => void;
}) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  const quick = quickDays(today);
  const custom = !quick.some((chip) => chip.date === date);
  const calendarWord = t('finance.entry.date.calendar');
  const calendarLabel = custom ? formatDate(date) : calendarWord;
  const quickLabels = quick.map(({ key }) => t(`finance.entry.date.${key}`));
  // Measured at the natural size, off screen: the three quick labels, then every label the
  // calendar chip can show.
  const measured = [...quickLabels, calendarWord, ...SAMPLE_DAYS.map((day) => formatDate(day))];
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [chipWidth, setChipWidth] = useState(0);
  // The chip's text room: its width less the padding and hairline, and the icon on "Lịch".
  const room = chipWidth - 2 * CHIP_PADDING - 2;
  const fit = chipLabelFit(
    sharedLabelScale(
      measured.map((_, index) => (index < quickLabels.length ? room : room - CALENDAR_ICON - spacing[1])),
      measured.map((text) => widths[text] ?? 0),
    ),
    PixelRatio.getFontScale(),
  );
  const { scale } = fit;
  // Two lines of the label at the default size, plus the chip's breathing room.
  const chipHeight = fit.lines === 2 ? 2 * typography.label.lineHeight + 8 : DATE_CHIP_HEIGHT;
  const ink = (selected: boolean, disabled: boolean) =>
    selected ? colors.surfaceBase : disabled ? colors.inkDisabled : colors.inkPrimary;
  const labelStyle = (selected: boolean, disabled: boolean) => [
    typography.label,
    scale < 1 ? { fontSize: typography.label.fontSize * scale, lineHeight: typography.label.lineHeight * scale } : null,
    { color: ink(selected, disabled), flexShrink: 1 },
  ];

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('finance.entry.date.label')}
      style={{ flexDirection: 'row', gap: spacing[2], paddingHorizontal: spacing.margin }}
      testID="entry.date"
    >
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, top: 0, opacity: 0, alignItems: 'flex-start' }}
        testID="entry.date.measure"
      >
        {measured.map((text, index) => (
          <Text
            key={index}
            onLayout={(event) => {
              const { width } = event.nativeEvent.layout;
              setWidths((current) => (current[text] === width ? current : { ...current, [text]: width }));
            }}
            style={typography.label}
          >
            {text}
          </Text>
        ))}
      </View>
      {quick.map(({ key, date: day }, index) => {
        const selected = day === date;
        const disabled = !isSelectableDay(day, minDate, today);
        const label = quickLabels[index];
        return (
          <TapTarget
            key={key}
            accessibilityRole="radio"
            accessibilityLabel={t('finance.entry.date.chipSpoken', { label, date: formatDate(day, 'weekdayShort') })}
            accessibilityState={{ checked: selected }}
            disabled={disabled}
            onPress={() => onSelect(day)}
            onLayout={index === 0 ? (event) => setChipWidth(event.nativeEvent.layout.width) : undefined}
            style={{ flex: 1, flexBasis: 0, alignItems: 'stretch' }}
            testID={`entry.date.${key}`}
          >
            <ChipFace selected={selected} disabled={disabled} minHeight={chipHeight} testID={`entry.date.${key}.chip`}>
              <Text numberOfLines={fit.lines} style={labelStyle(selected, disabled)}>
                {label}
              </Text>
            </ChipFace>
          </TapTarget>
        );
      })}
      <TapTarget
        accessibilityRole="radio"
        accessibilityLabel={
          custom
            ? t('finance.entry.date.chipSpoken', {
                label: calendarWord,
                date: formatDate(date, 'weekdayShort'),
              })
            : calendarWord
        }
        accessibilityHint={t('finance.entry.date.calendarHint')}
        accessibilityState={{ checked: custom, expanded: pickerOpen }}
        onPress={onToggleCalendar}
        style={{ flex: 1, flexBasis: 0, alignItems: 'stretch' }}
        testID="entry.date.calendar"
      >
        <ChipFace
          selected={custom}
          disabled={false}
          open={pickerOpen}
          minHeight={chipHeight}
          testID="entry.date.calendar.chip"
        >
          {/* Open, the glyph turns to a caret up, as "Thêm" does to "Thu gọn": tapping again closes. */}
          <Icon name={pickerOpen ? 'caret-up' : 'calendar-blank'} color={ink(custom, false)} size={CALENDAR_ICON} />
          <Text numberOfLines={fit.lines} style={labelStyle(custom, false)} testID="entry.date.calendar.label">
            {calendarLabel}
          </Text>
        </ChipFace>
      </TapTarget>
    </View>
  );
}
