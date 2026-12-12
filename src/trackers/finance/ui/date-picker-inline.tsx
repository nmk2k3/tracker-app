// DESIGN.md date-picker-inline (CAP-2, AD-7): a month grid that takes the place of the
// chips + numpad block in the entry sheet, at that block's height (it scrolls if taller),
// so the sheet never resizes. A month header with ‹ › arrows, weekday initials Monday
// first, and seven columns of 36px day marks inside 48dp hit areas, on 8px side margins
// so seven of them fit a 360dp phone (DESIGN.md Layout). The selected day fills with ink;
// today carries a thin ink ring; days after today are ink-disabled and inert (AD-7), and
// the forward arrow stops at this month. Any past day can be picked: backfill before a
// wallet's start date is allowed (AD-6). It opens on the sticky
// date's month.
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { formatDate, parseLocalDate, weekdayInitials } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { Icon } from '../../../ui/icons';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';
import { monthWeeks } from '../app/calendar';

export const DAY_MARK_SIZE = 36;
/** Day numbers stay inside their fixed 36dp marks at any OS text size. */
const MAX_FONT_SCALE = 1.4;

type Month = { year: number; month: number };

const monthOf = (date: string): Month => {
  const { year, month } = parseLocalDate(date);
  return { year, month };
};
const order = ({ year, month }: Month) => year * 12 + (month - 1);
const fromOrder = (value: number): Month => ({ year: Math.floor(value / 12), month: (value % 12) + 1 });
const firstOf = ({ year, month }: Month) => `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`;

export function DatePickerInline({
  selected,
  today,
  onPick,
  scroll = true,
}: {
  selected: string;
  today: string;
  onPick: (date: string) => void;
  /** In the entry sheet it scrolls within the block's height; in its own sheet it sizes to its content. */
  scroll?: boolean;
}) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const [shown, setShown] = useState(() => order(monthOf(selected)));
  const month = fromOrder(shown);
  const canGoForward = shown < order(monthOf(today));
  const weeks = monthWeeks(month.year, month.month);
  const Frame = scroll ? ScrollView : View;
  const inset = { paddingHorizontal: spacing[2], paddingBottom: spacing[2] };

  const arrow = (direction: 'previous' | 'next') => {
    const enabled = direction === 'previous' || canGoForward;
    return (
      <TapTarget
        accessibilityRole="button"
        accessibilityLabel={t(
          direction === 'previous' ? 'finance.entry.date.previousMonth' : 'finance.entry.date.nextMonth',
        )}
        disabled={!enabled}
        onPress={() => setShown((current) => current + (direction === 'previous' ? -1 : 1))}
        testID={`entry.datePicker.${direction === 'previous' ? 'prev' : 'next'}`}
      >
        <Icon
          name={direction === 'previous' ? 'caret-left' : 'caret-right'}
          color={enabled ? colors.inkPrimary : colors.inkDisabled}
          size={20}
        />
      </TapTarget>
    );
  };

  return (
    <Frame
      {...(scroll
        ? { contentContainerStyle: inset, style: { backgroundColor: colors.surfaceRaised } }
        : { style: [inset, { backgroundColor: colors.surfaceRaised }] })}
      testID="entry.datePicker"
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {arrow('previous')}
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          style={[typography.label, { color: colors.inkPrimary }]}
          testID="entry.datePicker.month"
        >
          {formatDate(firstOf(month), 'monthYear')}
        </Text>
        {arrow('next')}
      </View>
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', marginBottom: spacing[1] }}
      >
        {weekdayInitials().map((initial, index) => (
          <Text
            key={index}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={[typography.meta, { flex: 1, textAlign: 'center', color: colors.inkSecondary }]}
          >
            {initial}
          </Text>
        ))}
      </View>
      {weeks.map((week, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {week.map((day, column) => {
            if (day === null) return <View key={column} style={{ flex: 1 }} />;
            const isSelected = day === selected;
            const enabled = day <= today;
            const isToday = day === today;
            return (
              <View key={column} style={{ flex: 1, alignItems: 'center' }}>
                <TapTarget
                  accessibilityRole="button"
                  accessibilityLabel={formatDate(day, 'long')}
                  accessibilityState={{ selected: isSelected }}
                  disabled={!enabled}
                  onPress={() => onPick(day)}
                  testID={`entry.datePicker.day.${day}`}
                >
                  <View
                    style={{
                      width: DAY_MARK_SIZE,
                      height: DAY_MARK_SIZE,
                      borderRadius: radius.full,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isSelected ? colors.inkPrimary : 'transparent',
                      borderWidth: isToday && !isSelected ? 1.5 : 0,
                      borderColor: colors.inkPrimary,
                    }}
                    testID={`entry.datePicker.day.${day}.mark`}
                  >
                    <Text
                      maxFontSizeMultiplier={MAX_FONT_SCALE}
                      style={[
                        typography.label,
                        {
                          color: isSelected ? colors.surfaceBase : enabled ? colors.inkPrimary : colors.inkDisabled,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {formatDate(day, 'day')}
                    </Text>
                  </View>
                </TapTarget>
              </View>
            );
          })}
        </View>
      ))}
    </Frame>
  );
}
