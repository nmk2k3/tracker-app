// Blocking screen shown when the database cannot be opened or migrated (AD-19).
// i18next is initialised with the device language before the gate runs, so this
// screen renders in that language even when the stored `core.language` is unreachable.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useT } from '../platform/i18n';

export function DatabaseErrorScreen({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <View style={styles.container} testID="core.dbError">
      <Text accessibilityRole="header" style={styles.title}>
        {t('core.dbError.title')}
      </Text>
      <Text style={styles.body}>{t('core.dbError.body')}</Text>
      <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button} testID="core.dbError.retry">
        <Text style={styles.buttonLabel}>{t('core.dbError.retry')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  title: { fontSize: 20, fontWeight: '600', textAlign: 'center' },
  body: { fontSize: 16, textAlign: 'center' },
  button: { minHeight: 48, minWidth: 48, paddingHorizontal: 24, justifyContent: 'center' },
  buttonLabel: { fontSize: 16, fontWeight: '600' },
});
