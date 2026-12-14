// Home's headline figures (CAP-7, AD-6; DESIGN.md headline-figure): "Còn lại" and "Đã chi
// tháng này" side by side on the paper, no card behind them. Each is a label in `label` /
// ink-secondary over the figure in `amount-display` / ink-primary, on one line that
// shrinks to fit rather than dropping a digit. The digits carry the figure: the currency
// symbol is set smaller in ink-secondary, so the number reads first. Not interactive yet (Wallets and Overview
// arrive in Epics 3 and 4). Shown from the first frame, at 0 before any entry.
//
// Both figures are measured off screen at full size. Side by side, a figure may shrink to
// fit its half of the row, but never below 0.8 of its unscaled 24px: past that the two
// stack, each on the full width, so a huge balance never sits tiny beside a full-size
// neighbour. The layout changes only when a figure's text or the font size does.
import { useState } from 'react';
import { Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { formatMoney, formatMoneyParts, NBSP } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { useTheme } from '../../../ui/theme';

/** The smallest a figure shrinks to: 999.999.999.999 ₫ still fits a 320dp screen. */
const MIN_FIGURE_SCALE = 0.3;

/** The shared scale's margin under the exact fit ratio. */
const FIT_MARGIN = 0.97;

/** The currency symbol's size beside the digits. */
const SYMBOL_SCALE = 0.6;

/** Side by side, a figure is never drawn smaller than this share of its unscaled size. */
const MIN_SIDE_BY_SIDE = 0.8;

/** The key dot before each label, in the colour of its share of the split bar. */
const KEY_DOT = 8;

/** The figures' size (2026-12-14): a calm summary at weight 500, smaller than amount-display. */
const FIGURE_SIZE = 24;
const FIGURE_LINE = 30;

/** The split bar under the figures: what is left, then what was spent, as shares of the month. */
const SPLIT_HEIGHT = 6;
const SPLIT_GAP = 3;

/**
 * The spent share of the split bar, 0–1: the month's spending over what was spent plus what
 * is left (a negative balance counts as nothing left). Null when there is nothing to split.
 */
export function spentShare(moneyLeft: number, spentThisMonth: number): number | null {
  const left = Math.max(0, moneyLeft);
  const spent = Math.max(0, spentThisMonth);
  return left + spent > 0 ? spent / (left + spent) : null;
}

/**
 * Whether two figures of these natural widths (measured at the OS font scale) must stack
 * in a row of `width` with `gap` between them: true when fitting either into its half
 * would draw it below `MIN_SIDE_BY_SIDE` of its unscaled size.
 */
export function figuresStack(natural: readonly number[], width: number, gap: number, fontScale = 1): boolean {
  if (width <= 0) return false;
  const half = (width - gap) / 2;
  return natural.some((value) => value > 0 && (half / value) * fontScale < MIN_SIDE_BY_SIDE);
}

/**
 * Side by side, the one scale both figures are drawn at: the smaller of their fit ratios,
 * so the pair keeps equal weight (a long balance never shrinks alone). 1 when both fit.
 */
export function sharedScale(natural: readonly number[], width: number, gap: number): number {
  if (width <= 0) return 1;
  const half = (width - gap) / 2;
  // A hair under the exact ratio, so the line fit never has to shrink one of them further.
  const fit = Math.min(1, ...natural.filter((value) => value > 0).map((value) => half / value));
  return fit < 1 ? fit * FIT_MARGIN : 1;
}

export function HomeFigures({ moneyLeft, spentThisMonth }: { moneyLeft: number; spentThisMonth: number }) {
  const { colors, radius, spacing } = useTheme();
  const share = spentShare(moneyLeft, spentThisMonth);
  const [width, setWidth] = useState(0);
  const [natural, setNatural] = useState<[number, number]>([0, 0]);
  const minors = [moneyLeft, spentThisMonth] as const;
  const gap = spacing[4];
  const { fontScale } = useWindowDimensions();
  const stacked = figuresStack(natural, width, gap, fontScale);
  const scale = stacked ? 1 : sharedScale(natural, width, gap);
  const measure = (index: 0 | 1) => (event: LayoutChangeEvent) => {
    const value = event.nativeEvent.layout.width;
    setNatural((current) => {
      if (current[index] === value) return current;
      const next: [number, number] = [current[0], current[1]];
      next[index] = value;
      return next;
    });
  };
  return (
    <View style={{ paddingTop: spacing[3], gap: spacing[3] }}>
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{
          flexDirection: stacked ? 'column' : 'row',
          // Side by side the labels and figures share their lines, top-aligned.
          alignItems: stacked ? 'stretch' : 'flex-start',
          gap: stacked ? spacing[3] : gap,
        }}
        testID="home.figures"
      >
        {/* The measuring line: never seen, never read out, wide enough that nothing wraps. */}
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', left: 0, top: 0, width: 4000, opacity: 0, flexDirection: 'row' }}
        >
          {minors.map((minor, index) => (
            <FigureAmount
              key={index}
              minor={minor}
              onLayout={measure(index as 0 | 1)}
              testID={`home.figures.measure.${index}`}
              style={{ alignSelf: 'flex-start' }}
            />
          ))}
        </View>
        <Figure
          labelKey="finance.home.figures.left"
          tone="income"
          minor={moneyLeft}
          stacked={stacked}
          scale={scale}
          testID="home.figure.left"
        />
        <Figure
          labelKey="finance.home.figures.spent"
          tone="expense"
          minor={spentThisMonth}
          stacked={stacked}
          scale={scale}
          testID="home.figure.spent"
        />
      </View>
      {/* The month split in two, like a ribbon: green for what is left, coral for what went.
      Decorative: the figures above carry the numbers. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          flexDirection: 'row',
          gap: share !== null && share > 0 && share < 1 ? SPLIT_GAP : 0,
          height: SPLIT_HEIGHT,
          borderRadius: radius.full,
          overflow: 'hidden',
          backgroundColor: colors.surfaceSunken,
        }}
        testID="home.figures.split"
      >
        {share !== null ? (
          <>
            <View
              style={{
                flex: 1 - share,
                minWidth: share < 1 ? SPLIT_HEIGHT : 0,
                backgroundColor: colors.income,
                borderRadius: radius.full,
              }}
              testID="home.figures.split.left"
            />
            <View
              style={{
                flex: share,
                // A small share still shows as a round dot, never a hairline.
                minWidth: share > 0 ? SPLIT_HEIGHT * 2 : 0,
                backgroundColor: colors.expense,
                borderRadius: radius.full,
              }}
              testID="home.figures.split.spent"
            />
          </>
        ) : null}
      </View>
    </View>
  );
}

function Figure({
  labelKey,
  tone,
  minor,
  stacked,
  scale,
  testID,
}: {
  labelKey: string;
  /** The key dot's colour, matching its share of the split bar. */
  tone: 'income' | 'expense';
  minor: number;
  stacked: boolean;
  scale: number;
  testID: string;
}) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  const label = t(labelKey);
  return (
    <View
      accessible
      accessibilityLabel={t('finance.home.figures.spoken', {
        label,
        amount: formatMoney(minor, { variant: 'spoken' }),
      })}
      style={stacked ? undefined : { flex: 1, flexBasis: 0 }}
      testID={testID}
    >
      {/* The label with a key dot in its colour on the split bar below. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginBottom: 2 }}>
        <View
          style={{ width: KEY_DOT, height: KEY_DOT, borderRadius: KEY_DOT / 2, backgroundColor: colors[tone] }}
          testID={`${testID}.dot`}
        />
        <Text style={[typography.meta, { flexShrink: 1, color: colors.inkSecondary }]}>{label}</Text>
      </View>
      <FigureAmount minor={minor} fit scale={scale} testID={`${testID}.amount`} />
    </View>
  );
}

/** A figure's amount: the digits in `amount-display` ink, the symbol smaller in ink-secondary. */
function FigureAmount({
  minor,
  fit = false,
  scale = 1,
  onLayout,
  style,
  testID,
}: {
  minor: number;
  fit?: boolean;
  /** The pair's shared scale; the fit to the line stays on as a last guard. */
  scale?: number;
  onLayout?: (event: LayoutChangeEvent) => void;
  style?: { alignSelf: 'flex-start' };
  testID: string;
}) {
  const { colors, typography } = useTheme();
  const { sign, amount, symbol, placement } = formatMoneyParts(minor);
  const size = FIGURE_SIZE * scale;
  // The space before a trailing symbol is set at the symbol's size, so the gap stays small.
  const mark = (
    <Text style={{ fontSize: Math.round(size * SYMBOL_SCALE), color: colors.inkSecondary }}>
      {placement === 'suffix' ? `${NBSP}${symbol}` : symbol}
    </Text>
  );
  return (
    <Text
      numberOfLines={fit ? 1 : undefined}
      adjustsFontSizeToFit={fit}
      minimumFontScale={fit ? MIN_FIGURE_SCALE : undefined}
      onLayout={onLayout}
      style={[
        typography.amountDisplay,
        { fontSize: FIGURE_SIZE, lineHeight: FIGURE_LINE, fontWeight: '500', letterSpacing: -0.2 },
        scale < 1 && { fontSize: size },
        { color: colors.inkPrimary },
        style,
      ]}
      testID={testID}
    >
      {sign}
      {placement === 'prefix' ? mark : null}
      {amount}
      {placement === 'suffix' ? mark : null}
    </Text>
  );
}
