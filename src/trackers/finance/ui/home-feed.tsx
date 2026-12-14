// Home's recent feed (CAP-1, CAP-7, AD-21; DESIGN.md day-group-header and entry-row): the
// last 7 logged days, newest first, each a header (the day in `label`, its spending in
// `meta`, right-aligned) over its rows, ruled like notebook lines with hairline dividers.
// A row is the category icon, the label (the note, else the category) with the wallet
// under it, and the signed amount on the right; a transfer reads "from → to" in the
// neutral transfer ink. Rows grow with large text rather than truncate. Not interactive
// yet: edit and delete arrive in Story 1.8.
// Between the logged days, and from the newest one to yesterday, a run of days with
// nothing logged shows as one open slot (the calendar's amber empty-day dot, never a
// warning): "9/12 – 12/12 · Chưa ghi", with "Ghi bù". Tapping it puts the sticky date on
// the run's first day and opens the entry sheet, so a backfill starts in one tap.
import { useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatDate, formatMoney, NBSP, parseLocalDate } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { Icon, isIconName } from '../../../ui/icons';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';
import {
  weekStrip,
  withGaps,
  type FeedDay,
  type FeedGap,
  type FeedLabel,
  type HomeFeedEntry,
  type HomeFeedRow,
  type HomeFeedTransfer,
} from '../app/queries';
import { dayParts } from './day-switcher';
import { useStickyDate } from './sticky-date';

const ROW_MIN_HEIGHT = 56;
/** The tinted disc a row's icon sits on, and the icon inside it. */
const BADGE_SIZE = 36;
const ICON_SIZE = 20;
/**
 * The day header's height at the default font: three dot-grid pitches, so rows start on the
 * grid when the figures sit side by side at the default font (larger text or stacked figures shift it).
 */
const DAY_HEADER_HEIGHT = 48;
/** The widest a row's amount may grow before it shrinks, so the label keeps its room. */
const AMOUNT_MAX_WIDTH = '55%';
/** The empty-day dot, as on the calendar's day cells. */
const GAP_DOT = 8;

/** A label from i18n when it has a key, else the user's own name. */
function useLabel() {
  const t = useT();
  return (label: FeedLabel) => (label.labelKey !== null ? t(label.labelKey) : (label.label ?? ''));
}

export function HomeFeed({
  days,
  today,
  onAdd,
  weekShown = false,
}: {
  days: FeedDay<HomeFeedRow>[];
  today: string;
  /** Opens the entry sheet, after a gap has put the sticky date on its first day. */
  onAdd: () => void;
  /** The week strip above shows this week's open days, so no gap repeats them. */
  weekShown?: boolean;
}) {
  const { spacing } = useTheme();
  const slots = useMemo(
    () => withGaps(days, today, weekShown ? weekStrip(days, today)[0].date : undefined),
    [days, today, weekShown],
  );
  if (days.length === 0) return null;
  return (
    // Under the week strip the feed follows straight on: the strip and the days are one unit.
    <View style={{ paddingTop: weekShown ? 0 : spacing[4] }} testID="home.feed">
      {slots.map((slot) =>
        slot.type === 'gap' ? (
          <GapRow key={`gap.${slot.gap.from}`} gap={slot.gap} today={today} onAdd={onAdd} />
        ) : (
          <View key={slot.day.date}>
            <DayHeader date={slot.day.date} total={slot.day.total} today={today} />
            {slot.day.rows.map((row) =>
              row.type === 'entry' ? <EntryRow key={row.id} row={row} /> : <TransferRow key={row.id} row={row} />,
            )}
          </View>
        ),
      )}
    </View>
  );
}

/**
 * One day reads like a day header, "Hôm qua" then "12/12"; a run reads "9/12 – 12/12",
 * with the year when it is not this one.
 */
function useGapRange(gap: FeedGap, today: string): { primary: string; secondary: string | null; spoken: string } {
  const t = useT();
  if (gap.from === gap.to) {
    const parts = dayParts(gap.from, today);
    const day = 'key' in parts.primary ? t(parts.primary.key) : t(`core.format.weekday.${parts.primary.weekday}`);
    const date = formatDate(gap.from, parts.secondary);
    return { primary: day, secondary: date.replace(/ /g, NBSP), spoken: `${day} ${date}` };
  }
  const year = parseLocalDate(today).year;
  const date = (day: string) => formatDate(day, parseLocalDate(day).year === year ? 'short' : 'shortYear');
  const range = { from: date(gap.from), to: date(gap.to) };
  // Each date stays on one line ("Dec 9"); the range may break only around the dash.
  const unbroken = { from: range.from.replace(/ /g, NBSP), to: range.to.replace(/ /g, NBSP) };
  return {
    primary: t('finance.home.feed.gap.range', unbroken),
    secondary: null,
    spoken: t('finance.home.feed.gap.spokenRange', range),
  };
}

function GapRow({ gap, today, onAdd }: { gap: FeedGap; today: string; onAdd: () => void }) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const range = useGapRange(gap, today);
  const fillIn = () => {
    useStickyDate.getState().select(gap.from);
    onAdd();
  };
  return (
    <TapTarget
      accessibilityRole="button"
      accessibilityLabel={t('finance.home.feed.gap.spoken', { range: range.spoken })}
      onPress={fillIn}
      // Space above as below, so the slot reads as its own day, not the last line of the group above.
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: spacing[3],
        marginTop: spacing[4],
      }}
      testID={`home.feed.gap.${gap.from}`}
    >
      {/* An open slot in the icon column: a dashed amber ring with the empty-day dot inside. */}
      <View
        style={{
          width: BADGE_SIZE,
          height: BADGE_SIZE,
          borderRadius: BADGE_SIZE / 2,
          borderWidth: 1.5,
          borderStyle: 'dashed',
          borderColor: colors.emptyDay,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        testID={`home.feed.gap.${gap.from}.slot`}
      >
        <View
          style={{ width: GAP_DOT, height: GAP_DOT, borderRadius: GAP_DOT / 2, backgroundColor: colors.emptyDay }}
        />
      </View>
      <Text
        style={[typography.label, { flex: 1, color: colors.inkSecondary }]}
        testID={`home.feed.gap.${gap.from}.label`}
      >
        {range.primary}
        <Text style={{ fontWeight: '400' }}>
          {range.secondary !== null ? `  ${range.secondary}` : null}
          {/* "· Chưa ghi" wraps as one piece: the line may break only before the dot. */}
          {` ·${NBSP}${t('finance.home.feed.gap.label').replace(/ /g, NBSP)}`}
        </Text>
      </Text>
      {/* "Ghi bù" as a small accent-tinted pill, sized to its word. */}
      <View
        style={{
          backgroundColor: colors.accentFill,
          borderRadius: radius.full,
          paddingHorizontal: spacing[3],
          paddingVertical: spacing[1] + 2,
        }}
        testID={`home.feed.gap.${gap.from}.action`}
      >
        <Text style={[typography.label, { color: colors.accent, fontWeight: '600' }]}>
          {t('finance.home.feed.gap.action')}
        </Text>
      </View>
    </TapTarget>
  );
}

function DayHeader({ date, total, today }: { date: string; total: number; today: string }) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const parts = dayParts(date, today);
  const day = 'key' in parts.primary ? t(parts.primary.key) : t(`core.format.weekday.${parts.primary.weekday}`);
  const shortDate = formatDate(date, parts.secondary);
  const spoken =
    total > 0
      ? t('finance.home.feed.day.spokenTotal', {
          day,
          date: shortDate,
          total: formatMoney(total, { variant: 'spoken' }),
        })
      : t('finance.home.feed.day.spoken', { day, date: shortDate });
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={spoken}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[3],
        minHeight: DAY_HEADER_HEIGHT,
        paddingTop: spacing[4],
        paddingBottom: spacing[2],
      }}
      testID={`home.feed.day.${date}`}
    >
      <Text style={[typography.label, { flex: 1, color: colors.inkPrimary }]}>
        {day}
        {'  '}
        <Text style={{ color: colors.inkSecondary, fontWeight: '400' }}>{shortDate}</Text>
      </Text>
      {total > 0 ? (
        // The day's spending as a small coral-tinted tag, so each day's cost stands out.
        <View
          style={{
            backgroundColor: colors.expenseFill,
            borderRadius: radius.full,
            paddingHorizontal: spacing[2],
            paddingVertical: 2,
            maxWidth: AMOUNT_MAX_WIDTH,
          }}
          testID={`home.feed.day.${date}.tag`}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[typography.meta, { color: colors.expense, fontWeight: '600' }]}
            testID={`home.feed.day.${date}.total`}
          >
            {formatMoney(total, { sign: 'expense' })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Row({
  icon,
  label,
  meta,
  amount,
  amountColor,
  badgeColor,
  spoken,
  testID,
}: {
  icon: string;
  label: string;
  meta: string;
  amount: string;
  amountColor: string;
  /** The tint of the disc behind the icon: the kind's colour, faint. */
  badgeColor: string;
  spoken: string;
  testID: string;
}) {
  const { colors, spacing, typography } = useTheme();
  // A row is one ruled line at the default font size (DESIGN.md entry-row); with a larger
  // font it grows rather than truncate (EXPERIENCE.md).
  const oneLine = useWindowDimensions().fontScale <= 1;
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[3],
        minHeight: ROW_MIN_HEIGHT,
        paddingVertical: spacing[2],
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.borderHairline,
      }}
      testID={testID}
    >
      <View
        style={{
          width: BADGE_SIZE,
          height: BADGE_SIZE,
          borderRadius: BADGE_SIZE / 2,
          backgroundColor: badgeColor,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        testID={`${testID}.badge`}
      >
        <Icon name={isIconName(icon) ? icon : 'dots-three'} color={amountColor} size={ICON_SIZE} />
      </View>
      <View style={{ flex: 1 }}>
        <Text
          numberOfLines={oneLine ? 1 : undefined}
          style={[typography.body, { color: colors.inkPrimary }]}
          testID={`${testID}.label`}
        >
          {label}
        </Text>
        <Text style={[typography.meta, { color: colors.inkSecondary }]} testID={`${testID}.meta`}>
          {meta}
        </Text>
      </View>
      {/* One line that shrinks to fit: every digit shows, and the label keeps its room. */}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[typography.amount, { color: amountColor, textAlign: 'right', maxWidth: AMOUNT_MAX_WIDTH }]}
        testID={`${testID}.amount`}
      >
        {amount}
      </Text>
    </View>
  );
}

function EntryRow({ row }: { row: HomeFeedEntry }) {
  const t = useT();
  const name = useLabel();
  const { colors } = useTheme();
  const label = row.note ?? name(row.category);
  const wallet = name(row.wallet);
  return (
    <Row
      icon={row.icon}
      label={label}
      meta={wallet}
      amount={formatMoney(row.value, { sign: row.kind })}
      amountColor={row.kind === 'income' ? colors.income : colors.expense}
      badgeColor={row.kind === 'income' ? colors.incomeFill : colors.expenseFill}
      spoken={t('finance.home.feed.row.spoken', {
        label,
        wallet,
        amount: formatMoney(row.value, { variant: 'spoken', sign: row.kind }),
      })}
      testID={`home.feed.row.${row.id}`}
    />
  );
}

function TransferRow({ row }: { row: HomeFeedTransfer }) {
  const t = useT();
  const name = useLabel();
  const { colors } = useTheme();
  const from = name(row.from);
  const to = name(row.to);
  return (
    <Row
      icon="arrows-left-right"
      label={t('finance.home.feed.transfer.label', { from, to })}
      meta={t('finance.home.feed.transfer.meta')}
      amount={formatMoney(row.amount, { sign: 'transfer' })}
      amountColor={colors.transfer}
      badgeColor={colors.surfaceSunken}
      spoken={t('finance.home.feed.transfer.spoken', {
        from,
        to,
        amount: formatMoney(row.amount, { variant: 'spoken', sign: 'transfer' }),
      })}
      testID={`home.feed.row.${row.id}`}
    />
  );
}
