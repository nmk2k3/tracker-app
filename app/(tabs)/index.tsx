import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/platform/i18n';
import { BackToToday, DaySwitcher } from '@/trackers/finance/ui/day-switcher';
import { HomeEmptyState } from '@/trackers/finance/ui/home-empty-state';
import { RoundButton } from '@/ui/buttons';
import { DotGridCanvas } from '@/ui/dot-grid-canvas';
import { useTheme } from '@/ui/theme';

// Home on the dot-grid paper (UX-DR4), composed from module widgets (AD-21). The add
// button (56px accent circle, bottom right, in the thumb zone) opens the entry sheet; the
// empty state shows until the first entry exists. The day switcher under the title shows
// and changes the day new entries go to (the sticky date); tapping the day opens the month
// picker sheet. Figures and the feed arrive in 1.7.
export default function Home() {
  const t = useT();
  const router = useRouter();
  const { scheme, colors, spacing, typography } = useTheme();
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
    <DotGridCanvas>
      {/* Dark icons on paper, light on ink (DESIGN.md setup-step): Android's default is white on cream. */}
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <SafeAreaView edges={['top', 'left', 'right']} style={[styles.page, { paddingHorizontal: spacing.margin }]}>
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
        <HomeEmptyState onAdd={openEntry} />
      </SafeAreaView>
      <View style={[styles.add, { right: spacing.margin, bottom: spacing[4] }]} testID="home.addSlot">
        <RoundButton label={t('finance.home.add')} icon="plus" onPress={openEntry} testID="home.add" />
      </View>
    </DotGridCanvas>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  add: { position: 'absolute' },
  header: { flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1, flexBasis: 0 },
  end: { alignItems: 'flex-end' },
});
