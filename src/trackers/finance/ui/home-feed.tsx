// Home's recent feed (CAP-1, CAP-7, AD-21; DESIGN.md day-group-header and entry-row): the
// last 7 logged days, newest first, each a header (the day in `label`, its spending in
// `meta`, right-aligned) over its rows, ruled like notebook lines with hairline dividers.
// A row is the category icon, the label (the note, else the category) with the wallet
// under it, and the signed amount on the right; a transfer reads "from → to" in the
// neutral transfer ink. Rows grow with large text rather than truncate. Not interactive
// yet: edit and delete arrive in Story 1.8.
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatDate, formatMoney } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { Icon, isIconName } from '../../../ui/icons';
import { useTheme } from '../../../ui/theme';
import type { FeedDay, FeedLabel, HomeFeedEntry, HomeFeedRow, HomeFeedTransfer } from '../app/queries';
import { dayParts } from './day-switcher';

const ROW_MIN_HEIGHT = 56;
const ICON_SIZE = 24;
/**
 * The day header's height at the default font: three dot-grid pitches, so rows start on the
 * grid when the figures sit side by side at the default font (larger text or stacked figures shift it).
 */
const DAY_HEADER_HEIGHT = 48;
/** The widest a row's amount may grow before it shrinks, so the label keeps its room. */
const AMOUNT_MAX_WIDTH = '55%';

/** A label from i18n when it has a key, else the user's own name. */
function useLabel() {
  const t = useT();
  return (label: FeedLabel) => (label.labelKey !== null ? t(label.labelKey) : (label.label ?? ''));
}

export function HomeFeed({ days, today }: { days: FeedDay<HomeFeedRow>[]; today: string }) {
  const { spacing } = useTheme();
  if (days.length === 0) return null;
  return (
    <View style={{ paddingTop: spacing[4] }} testID="home.feed">
      {days.map((day) => (
        <View key={day.date}>
          <DayHeader date={day.date} total={day.total} today={today} />
          {day.rows.map((row) =>
            row.type === 'entry' ? <EntryRow key={row.id} row={row} /> : <TransferRow key={row.id} row={row} />,
          )}
        </View>
      ))}
    </View>
  );
}

function DayHeader({ date, total, today }: { date: string; total: number; today: string }) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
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
        alignItems: 'flex-end',
        gap: spacing[3],
        minHeight: DAY_HEADER_HEIGHT,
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
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[typography.meta, { color: colors.inkSecondary, maxWidth: AMOUNT_MAX_WIDTH }]}
          testID={`home.feed.day.${date}.total`}
        >
          {formatMoney(total, { sign: 'expense' })}
        </Text>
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
  spoken,
  testID,
}: {
  icon: string;
  label: string;
  meta: string;
  amount: string;
  amountColor: string;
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
      <Icon name={isIconName(icon) ? icon : 'dots-three'} color={colors.inkSecondary} size={ICON_SIZE} />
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
      spoken={t('finance.home.feed.transfer.spoken', {
        from,
        to,
        amount: formatMoney(row.amount, { variant: 'spoken', sign: 'transfer' }),
      })}
      testID={`home.feed.row.${row.id}`}
    />
  );
}
