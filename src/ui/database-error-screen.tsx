// Blocking screen shown when the database cannot be opened or migrated (AD-19).
// i18next is initialised with the device language before the gate runs, so this
// screen renders in that language even when the stored `core.language` is unreachable.
// It renders before the database, so its theme is the OS scheme only, never `core.theme`.
import { StyleSheet, Text, View } from 'react-native';

import { useT } from '../platform/i18n';
import { TapTarget } from './tap-target';
import { ThemeProvider, useOsTheme } from './theme';

export function DatabaseErrorScreen({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  const { colors, radius, spacing, typography } = useOsTheme();
  const retry = t('core.dbError.retry');
  return (
    <ThemeProvider preference="system">
      <View
        style={[styles.container, { backgroundColor: colors.surfaceBase, padding: spacing[5], gap: spacing[4] }]}
        testID="core.dbError"
      >
        <Text accessibilityRole="header" style={[typography.title, styles.center, { color: colors.inkPrimary }]}>
          {t('core.dbError.title')}
        </Text>
        <Text style={[typography.body, styles.center, { color: colors.inkSecondary }]}>{t('core.dbError.body')}</Text>
        <TapTarget
          accessibilityRole="button"
          accessibilityLabel={retry}
          onPress={onRetry}
          style={{ backgroundColor: colors.accent, borderRadius: radius.md, paddingHorizontal: spacing[5] }}
          testID="core.dbError.retry"
        >
          <Text style={[typography.label, { color: colors.onAccent }]}>{retry}</Text>
        </TapTarget>
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});
