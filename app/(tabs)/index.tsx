import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatDate, parseLocalDate } from '@/platform/format';
import { useT } from '@/platform/i18n';
import { useHomeData } from '@/trackers/finance/app/queries';
import { HomeEmptyState } from '@/trackers/finance/ui/home-empty-state';
import { HomeFeed } from '@/trackers/finance/ui/home-feed';
import { HomeFigures } from '@/trackers/finance/ui/home-figures';
import { HomeWeek } from '@/trackers/finance/ui/home-week';
import { ROUND_BUTTON_SIZE, RoundButton } from '@/ui/buttons';
import { DotGridCanvas } from '@/ui/dot-grid-canvas';
import { useTheme } from '@/ui/theme';

// Home on the dot-grid paper (UX-DR4), composed from module widgets (AD-21). The add
// button (56px accent circle, bottom right, in the thumb zone) opens the entry sheet; the
// empty state shows until the first entry exists. The page is headed by the month, large,
// and the week strip under the figures shows which days of this week are logged. Home is the glance at the month across
// days, so it carries no day switcher (that belongs to a one-day view); a backfill starts
// from a feed's "Ghi bù" slot, and the entry sheet's date chips show the day. Under the
// title: the headline figures, then the recent feed (or the empty state until the first
// entry), all from one `useHomeData()` read (AD-14). The whole page
// scrolls, header included, on paper whose dots scroll with it; the add button stays put,
// and the page's bottom padding keeps the last row clear of it.
export default function Home() {
  const t = useT();
  const router = useRouter();
  const { scheme, colors, spacing, typography } = useTheme();
  const home = useHomeData();
  // Where the month's word sits, so the highlighter stroke runs under exactly it.
  const [title, setTitle] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  // One sheet per press: a second tap before the sheet covers Home is ignored, until Home
  // is focused again.
  const opening = useRef(false);
  useFocusEffect(
    useCallback(() => {
      opening.current = false;
    }, []),
  );
  const openEntry = () => {
    if (opening.current) return;
    opening.current = true;
    router.push('/entry');
  };
  return (
    <View style={[styles.page, { backgroundColor: colors.surfaceBase }]}>
      {/* Dark icons on paper, light on ink (DESIGN.md setup-step): Android's default is white on cream. */}
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.page}>
        <ScrollView contentContainerStyle={styles.grow} testID="home.scroll">
          {/* The paper scrolls with the page, so the rows stay written on the same dots. */}
          <DotGridCanvas
            style={{
              paddingHorizontal: spacing.margin,
              paddingBottom: ROUND_BUTTON_SIZE + 2 * spacing[4] + spacing[2],
            }}
            testID="home.paper"
          >
            {/* The page title: this month, large, like the head of a bullet-journal monthly
            spread, with the year beside it in ink-secondary. A 48dp line under 16dp, so the
            figures below start on the dot grid. */}
            <View
              accessible
              accessibilityRole="header"
              accessibilityLabel={formatDate(home.today, 'monthYear')}
              style={[styles.header, { paddingTop: spacing[4], gap: spacing[2] }]}
              testID="home.header"
            >
              {/* A highlighter stroke across the lower half of the month, slightly tilted, drawn
              under the word (absolute, so it never moves the baseline). */}
              {title ? (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: title.x - 4,
                    width: title.width + 8,
                    top: title.y + title.height * 0.46,
                    height: title.height * 0.3,
                    borderRadius: 4,
                    backgroundColor: colors.highlight,
                    transform: [{ rotate: '-1.5deg' }],
                  }}
                  testID="home.month.highlight"
                />
              ) : null}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                onLayout={(event) => setTitle(event.nativeEvent.layout)}
                style={[styles.pageTitle, { color: colors.inkPrimary }]}
                testID="home.month"
              >
                {formatDate(home.today, 'month')}
              </Text>
              <Text style={[typography.title, { color: colors.inkSecondary, fontWeight: '400' }]} testID="home.year">
                {parseLocalDate(home.today).year}
              </Text>
            </View>
            <HomeFigures moneyLeft={home.moneyLeft} spentThisMonth={home.spentThisMonth} />
            {home.hasEntries ? <HomeWeek days={home.days} today={home.today} onAdd={openEntry} /> : null}
            {home.hasEntries ? (
              <HomeFeed days={home.days} today={home.today} onAdd={openEntry} weekShown />
            ) : (
              <HomeEmptyState onAdd={openEntry} />
            )}
          </DotGridCanvas>
        </ScrollView>
      </SafeAreaView>
      <View style={[styles.add, { right: spacing.margin, bottom: spacing[4] }]} testID="home.addSlot">
        <RoundButton label={t('finance.home.add')} icon="plus" onPress={openEntry} testID="home.add" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  grow: { flexGrow: 1 },
  add: { position: 'absolute' },
  header: { flexDirection: 'row', alignItems: 'baseline' },
  // The page's display voice (DESIGN.md page-title): Inter 600, a step above amount-display.
  pageTitle: {
    fontFamily: 'Inter',
    fontSize: 40,
    lineHeight: 48,
    fontWeight: '600',
    letterSpacing: -0.8,
    flexShrink: 1,
  },
});
