// DESIGN.md date-banner (CAP-2, AD-7): while the sticky date is not today, a slim strip
// under the Home title says which day new entries go to and offers the way back:
// "Đang ghi cho Thứ Bảy 22/11 · Về hôm nay", the last part an accent text-button that puts
// the sticky date back on today. It sits on the empty-day fill (the notebook's
// highlighter, inviting rather than alarming), runs edge to edge across the page margins,
// and reads as one line of text. When that line does not fit (large text, a long weekday)
// the button goes under the text and the "·" is dropped, so it never dangles at a line end;
// the choice comes from widths measured off screen, never from the laid-out row, so the
// banner cannot flip between the two. Hidden on today.
import { useState } from 'react';
import { Text, View } from 'react-native';

import { formatDate } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';
import { today } from '../app/calendar';
import { useStickyDate } from './sticky-date';

const SEPARATOR = '·';

/** Whether the text, the separator and the button fit one row of `room` (unmeasured: yes). */
export function bannerFitsOneLine(room: number, widths: readonly number[], gaps: number): boolean {
  if (room <= 0 || widths.some((width) => width <= 0)) return true;
  return widths.reduce((sum, width) => sum + width, gaps) <= room;
}

export function DateBanner() {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  const date = useStickyDate((state) => state.date);
  const resetToToday = useStickyDate((state) => state.resetToToday);
  const [room, setRoom] = useState(0);
  const [widths, setWidths] = useState<Record<string, number>>({});
  if (date === today()) return null;

  const message = t('finance.home.dateBanner', { date: formatDate(date, 'weekdayShort') });
  const reset = t('finance.home.backToToday');
  const measured = [message, SEPARATOR, reset];
  // The separator's side padding and the button's trailing padding.
  const oneLine = bannerFitsOneLine(
    room,
    measured.map((text) => widths[text] ?? 0),
    3 * spacing[2],
  );

  return (
    <View
      style={{
        marginTop: spacing[3],
        marginHorizontal: -spacing.margin,
        paddingHorizontal: spacing.margin,
        backgroundColor: colors.emptyDayFill,
      }}
      testID="home.dateBanner"
    >
      {/* Natural widths, off screen: they decide one line or two. */}
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, top: 0, opacity: 0, alignItems: 'flex-start' }}
      >
        {measured.map((text, index) => (
          <Text
            key={text}
            testID={`home.dateBanner.measure.${index}`}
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
      <View
        onLayout={(event) => setRoom(event.nativeEvent.layout.width)}
        style={oneLine ? { flexDirection: 'row', alignItems: 'center' } : { alignItems: 'flex-start' }}
        testID={oneLine ? 'home.dateBanner.row' : 'home.dateBanner.stack'}
      >
        <Text
          accessibilityLiveRegion="polite"
          style={[
            typography.label,
            // An even inset above the text when the button sits under it (its 48dp target pads below).
            { flexShrink: 1, color: colors.inkPrimary, paddingVertical: spacing[3] },
            oneLine ? null : { paddingBottom: 0 },
          ]}
          testID="home.dateBanner.text"
        >
          {message}
        </Text>
        {oneLine ? (
          <Text
            accessible={false}
            importantForAccessibility="no"
            style={[typography.label, { color: colors.inkSecondary, paddingHorizontal: spacing[2] }]}
            testID="home.dateBanner.separator"
          >
            {SEPARATOR}
          </Text>
        ) : null}
        <TapTarget
          accessibilityRole="button"
          accessibilityLabel={reset}
          onPress={resetToToday}
          style={{ alignItems: 'flex-start', paddingRight: spacing[2] }}
          testID="home.dateBanner.reset"
        >
          <Text style={[typography.label, { color: colors.accent }]}>{reset}</Text>
        </TapTarget>
      </View>
    </View>
  );
}
