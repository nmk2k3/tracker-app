// Home's week strip (2026-12-14; DESIGN.md week-strip): the week holding today, Monday to
// Sunday. Today is a solid accent pill; a logged day's number sits on an accent-tinted disc
// over a small accent bullet; a past day with nothing logged gets a dashed amber ring and
// the calendar's amber empty-day dot (an open slot, never a warning); the days after today
// are faint, unmarked and cannot be tapped. Tapping a day puts the sticky date on it and opens the entry sheet. The strip
// reaches 8dp into the page margins so seven 48dp targets fit a 360dp screen (as the
// Calendar grid does). Every column keeps its size and its mark's slot, so nothing moves.
import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { formatDate, parseLocalDate, weekdayInitials } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';
import { weekStrip, type FeedDay, type HomeFeedRow, type WeekDay } from '../app/queries';
import { useStickyDate } from './sticky-date';

/** The disc or ring around a day's number. */
const RING_SIZE = 34;
const RING = 1.5;
/** Today's pill around its initial and number, and the room above the initial. */
const PILL_WIDTH = 40;
const PILL_PAD = 4;
/** The done bullet and the empty-day dot (as on the calendar and the feed's open slot): one size. */
const BULLET = 6;
const OPEN_DOT = 6;
/** Five dot-grid pitches, so the feed below starts on the grid. */
const COLUMN_HEIGHT = 80;
/** How far the strip reaches into each page margin. */
const BLEED = 8;

export function HomeWeek({
  days,
  today,
  onAdd,
}: {
  days: FeedDay<HomeFeedRow>[];
  today: string;
  /** Opens the entry sheet, after a tap has put the sticky date on that day. */
  onAdd: () => void;
}) {
  const t = useT();
  const { spacing } = useTheme();
  const week = useMemo(() => weekStrip(days, today), [days, today]);
  const initials = weekdayInitials();
  return (
    <View
      accessibilityRole="list"
      accessibilityLabel={t('finance.home.week.label')}
      // A wide break above: the figures close the month's head, the strip opens its days.
      style={{ flexDirection: 'row', marginHorizontal: -BLEED, paddingTop: spacing[6] }}
      testID="home.week"
    >
      {week.map((day, index) => (
        <Day key={day.date} day={day} initial={initials[index]} onAdd={onAdd} />
      ))}
    </View>
  );
}

function Day({ day, initial, onAdd }: { day: WeekDay; initial: string; onAdd: () => void }) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  const name = formatDate(day.date, 'weekdayShort');
  const spoken = t(
    day.future
      ? 'finance.home.week.future'
      : day.isToday
        ? day.logged
          ? 'finance.home.week.todayLogged'
          : 'finance.home.week.today'
        : day.logged
          ? 'finance.home.week.logged'
          : 'finance.home.week.open',
    { day: name },
  );
  const open = !day.logged && !day.future && !day.isToday;
  const pick = () => {
    useStickyDate.getState().select(day.date);
    onAdd();
  };
  // Today is the strip's one solid shape: an accent pill around its initial and number.
  // A logged day's number sits on an accent-tinted disc; an open day's in a dashed amber
  // ring (an open slot to fill); a later day is faint and bare.
  const disc = day.isToday
    ? undefined
    : day.logged
      ? { backgroundColor: colors.accentFill }
      : open
        ? { borderWidth: RING, borderStyle: 'dashed' as const, borderColor: colors.emptyDay }
        : undefined;
  const numberColor = day.isToday
    ? colors.onAccent
    : day.future
      ? colors.inkDisabled
      : day.logged
        ? colors.accent
        : colors.inkSecondary;
  const mark = day.logged
    ? { width: BULLET, height: BULLET, borderRadius: BULLET / 2, backgroundColor: colors.accent }
    : open
      ? { width: OPEN_DOT, height: OPEN_DOT, borderRadius: OPEN_DOT / 2, backgroundColor: colors.emptyDay }
      : undefined;
  return (
    <TapTarget
      accessibilityRole="button"
      accessibilityLabel={spoken}
      disabled={day.future}
      onPress={pick}
      style={{ flex: 1, flexBasis: 0, gap: spacing[1], minHeight: COLUMN_HEIGHT, justifyContent: 'flex-start' }}
      testID={`home.week.${day.date}`}
    >
      <View
        style={[
          {
            alignItems: 'center',
            width: PILL_WIDTH,
            borderRadius: PILL_WIDTH / 2,
            paddingTop: PILL_PAD,
            paddingBottom: (PILL_WIDTH - RING_SIZE) / 2,
          },
          day.isToday && { backgroundColor: colors.accent },
        ]}
        testID={`home.week.${day.date}.pill`}
      >
        <Text
          style={[
            typography.meta,
            {
              color: day.isToday ? colors.onAccent : colors.inkSecondary,
              fontWeight: day.isToday ? '600' : '400',
            },
          ]}
        >
          {initial}
        </Text>
        <View
          style={[
            {
              width: RING_SIZE,
              height: RING_SIZE,
              borderRadius: RING_SIZE / 2,
              alignItems: 'center',
              justifyContent: 'center',
            },
            disc,
          ]}
          testID={`home.week.${day.date}.number`}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[typography.label, { color: numberColor, fontWeight: day.isToday || day.logged ? '600' : '400' }]}
          >
            {parseLocalDate(day.date).day}
          </Text>
        </View>
      </View>
      {/* The mark's slot is always there, so a day that gets logged changes only its mark. */}
      <View style={{ height: OPEN_DOT, alignItems: 'center', justifyContent: 'center' }}>
        {mark ? <View style={mark} testID={`home.week.${day.date}.${day.logged ? 'done' : 'open'}`} /> : null}
      </View>
    </TapTarget>
  );
}
