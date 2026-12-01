// Blocking screen shown when the database cannot be opened or migrated (AD-19).
// i18next arrives with Story 1.3; this screen reads its keys from the locale files
// directly so it still works when the language setting in the database is unreachable.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import en from '../../locales/en.json';
import vi from '../../locales/vi.json';
import { deviceLanguage } from '../platform/i18n/device-language';

const STRINGS = { vi: vi.core.dbError, en: en.core.dbError };

export function DatabaseErrorScreen({ onRetry }: { onRetry: () => void }) {
  const t = STRINGS[deviceLanguage()];
  return (
    <View style={styles.container} testID="core.dbError">
      <Text accessibilityRole="header" style={styles.title}>
        {t.title}
      </Text>
      <Text style={styles.body}>{t.body}</Text>
      <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button} testID="core.dbError.retry">
        <Text style={styles.buttonLabel}>{t.retry}</Text>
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
