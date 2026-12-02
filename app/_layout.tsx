// Must stay the first import: polyfills crypto.getRandomValues for uuid v7 (AD-8).
import 'react-native-get-random-values';

import { Stack } from 'expo-router';

import { getSetting } from '@/core/app/setting-commands';
import { deviceLanguage, initI18n, resolveLanguage, setLanguage } from '@/platform/i18n';
import { seedFinance } from '@/trackers/finance/app/ensure-seeded';
import { DatabaseGate } from '@/ui/database-gate';
import { resolveThemePreference, setThemePreference, ThemeProvider, useTheme } from '@/ui/theme';

// AD-12: i18n starts synchronously in the device language, so even the database error
// screen is translated; the stored `core.language` is applied once the database is up.
initI18n(deviceLanguage());

// Module seeding (AD-18), run by the gate after migrations in the same startup attempt,
// then the user's stored language and theme. An unknown stored language keeps the device
// language; an unknown stored theme follows the OS scheme.
function seedModules() {
  seedFinance();
  const language = getSetting('core.language');
  setLanguage(resolveLanguage(language.ok ? language.value : null, deviceLanguage()));
  const theme = getSetting('core.theme');
  setThemePreference(resolveThemePreference(theme.ok ? theme.value : null));
}

function Routes() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surfaceBase } }} />;
}

// AD-19: no route renders until the database is open, migrated and seeded.
export default function RootLayout() {
  return (
    <ThemeProvider>
      <DatabaseGate init={seedModules}>
        <Routes />
      </DatabaseGate>
    </ThemeProvider>
  );
}
