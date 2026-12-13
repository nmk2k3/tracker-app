import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/platform/i18n';
import { useHomeData } from '@/trackers/finance/app/queries';
import { BackToToday, DaySwitcher } from '@/trackers/finance/ui/day-switcher';
import { HomeEmptyState } from '@/trackers/finance/ui/home-empty-state';
import { HomeFeed } from '@/trackers/finance/ui/home-feed';
import { HomeFigures } from '@/trackers/finance/ui/home-figures';
import { ROUND_BUTTON_SIZE, RoundButton } from '@/ui/buttons';
import { DotGridCanvas } from '@/ui/dot-grid-canvas';
import { useTheme } from '@/ui/theme';

// Home on the dot-grid paper (UX-DR4), composed from module widgets (AD-21). The add
// button (56px accent circle, bottom right, in the thumb zone) opens the entry sheet; the
// empty state shows until the first entry exists. The day switcher under the title shows
// and changes the day new entries go to (the sticky date); tapping the day opens the month
// picker sheet. Under the header: the headline figures, then the recent feed (or the empty
// state until the first entry), all from one `useHomeData()` read (AD-14). The whole page
// scrolls, header included, on paper whose dots scroll with it; the add button stays put,
// and the page's bottom padding keeps the last row clear of it.
export default function Home() {
  const t = useT();
  const router = useRouter();
  const { scheme, colors, spacing, typography } = useTheme();
  const home = useHomeData();
  // One sheet per press: a second tap before the sheet covers Home is ignored, until Home
  // is focused again.
  const opening = useRef(false);
  useFocusEffect(
    useCallback(() => {
      opening.current = false;
    }, []),
  );
  const openDayPicker = () => {
    if (opening.current) return;
    opening.current = true;
    router.push('/day-picker');
  };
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
            {/* The header: the title, the day switcher centred, and "↺" at the end. The two
            sides share the spare width equally, so the switcher stays in the middle. */}
            <View style={[styles.header, { paddingTop: spacing[4], gap: spacing[2] }]} testID="home.header">
              <View style={styles.side}>
                <Text
                  accessibilityRole="header"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[typography.title, { color: colors.inkPrimary }]}
                >
                  {t('core.appName')}
                </Text>
              </View>
              <DaySwitcher onOpenCalendar={openDayPicker} />
              <View style={[styles.side, styles.end]}>
                <BackToToday />
              </View>
            </View>
            <HomeFigures moneyLeft={home.moneyLeft} spentThisMonth={home.spentThisMonth} />
            {home.hasEntries ? <HomeFeed days={home.days} today={home.today} /> : <HomeEmptyState onAdd={openEntry} />}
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
  header: { flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1, flexBasis: 0 },
  end: { alignItems: 'flex-end' },
});
