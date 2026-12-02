import { StyleSheet, Text, View } from 'react-native';

import { useT } from '@/platform/i18n';

// Placeholder Home route; real composition arrives with later stories (AD-21).
export default function Home() {
  const t = useT();
  return (
    <View style={styles.container}>
      <Text>{t('core.appName')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
