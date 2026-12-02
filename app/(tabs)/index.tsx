import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/platform/i18n';
import { DotGridCanvas } from '@/ui/dot-grid-canvas';
import { useTheme } from '@/ui/theme';

// Home on the dot-grid paper (UX-DR4). Its content (figures, feed, add button) is
// composed here from module widgets in later stories (AD-21).
export default function Home() {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  return (
    <DotGridCanvas>
      <SafeAreaView edges={['top', 'left', 'right']} style={[styles.page, { paddingHorizontal: spacing.margin }]}>
        <Text accessibilityRole="header" style={[typography.title, { color: colors.inkPrimary, paddingTop: spacing[4] }]}>
          {t('core.appName')}
        </Text>
      </SafeAreaView>
    </DotGridCanvas>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
