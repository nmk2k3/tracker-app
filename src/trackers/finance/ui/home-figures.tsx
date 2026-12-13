// Home's headline figures (CAP-7, AD-6; DESIGN.md headline-figure): "Còn lại" and "Đã chi
// tháng này" side by side on the paper, no card behind them. Each is a label in `label` /
// ink-secondary over the figure in `amount-display` / ink-primary, on one line that
// shrinks to fit rather than dropping a digit. Not interactive yet (Wallets and Overview
// arrive in Epics 3 and 4). Shown from the first frame, at 0 before any entry.
//
// Both figures are measured off screen at full size. Side by side, a figure may shrink to
// fit its half of the row, but never below 0.8 of its unscaled 34px: past that the two
// stack, each on the full width, so a huge balance never sits tiny beside a full-size
// neighbour. The layout changes only when a figure's text or the font size does.
import { useState } from 'react';
import { Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { formatMoney } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { useTheme } from '../../../ui/theme';

/** The smallest a figure shrinks to: 999.999.999.999 ₫ still fits a 320dp screen. */
const MIN_FIGURE_SCALE = 0.3;

/** Side by side, a figure is never drawn smaller than this share of its unscaled size. */
const MIN_SIDE_BY_SIDE = 0.8;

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

export function HomeFigures({ moneyLeft, spentThisMonth }: { moneyLeft: number; spentThisMonth: number }) {
  const { colors, spacing, typography } = useTheme();
  const [width, setWidth] = useState(0);
  const [natural, setNatural] = useState<[number, number]>([0, 0]);
  const amounts = [formatMoney(moneyLeft), formatMoney(spentThisMonth)] as const;
  const gap = spacing[4];
  const { fontScale } = useWindowDimensions();
  const stacked = figuresStack(natural, width, gap, fontScale);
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
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'flex-end',
        gap: stacked ? spacing[3] : gap,
        // Header 64 + 32 + a 64 figure block: at the default font with the figures side by
        // side, the feed below starts on the dot grid (larger text or stacking shifts it).
        paddingTop: spacing[6],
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
        {amounts.map((amount, index) => (
          <Text
            key={index}
            onLayout={measure(index as 0 | 1)}
            testID={`home.figures.measure.${index}`}
            style={[typography.amountDisplay, { color: colors.inkPrimary, alignSelf: 'flex-start' }]}
          >
            {amount}
          </Text>
        ))}
      </View>
      <Figure
        labelKey="finance.home.figures.left"
        minor={moneyLeft}
        amount={amounts[0]}
        stacked={stacked}
        testID="home.figure.left"
      />
      <Figure
        labelKey="finance.home.figures.spent"
        minor={spentThisMonth}
        amount={amounts[1]}
        stacked={stacked}
        testID="home.figure.spent"
      />
    </View>
  );
}

function Figure({
  labelKey,
  minor,
  amount,
  stacked,
  testID,
}: {
  labelKey: string;
  minor: number;
  amount: string;
  stacked: boolean;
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
      <Text style={[typography.label, { color: colors.inkSecondary, marginBottom: spacing[1] }]}>{label}</Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={MIN_FIGURE_SCALE}
        style={[typography.amountDisplay, { color: colors.inkPrimary }]}
        testID={`${testID}.amount`}
      >
        {amount}
      </Text>
    </View>
  );
}
