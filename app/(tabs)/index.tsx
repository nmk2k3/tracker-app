import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/platform/i18n';
import { HomeEmptyState } from '@/trackers/finance/ui/home-empty-state';
import { DotGridCanvas } from '@/ui/dot-grid-canvas';
import { useTheme } from '@/ui/theme';

// Home on the dot-grid paper (UX-DR4), composed from module widgets (AD-21). Figures,
// feed and the add button arrive in Stories 1.5–1.7; until then it shows the empty state.
export default function Home() {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  return (
    <DotGridCanvas>
      <SafeAreaView edges={['top', 'left', 'right']} style={[styles.page, { paddingHorizontal: spacing.margin }]}>
        <Text accessibilityRole="header" style={[typography.title, { color: colors.inkPrimary, paddingTop: spacing[4] }]}>
          {t('core.appName')}
        </Text>
        <HomeEmptyState />
      </SafeAreaView>
    </DotGridCanvas>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
