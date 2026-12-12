// Must stay the first import: polyfills crypto.getRandomValues for uuid v7 (AD-8).
import 'react-native-get-random-values';

import { Stack } from 'expo-router';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { applyStoredCurrency, refreshSetupStatus, useSetupDone } from '@/core/app/app-settings';
import { useDayWatch } from '@/core/app/day-watch';
import { getSetting } from '@/core/app/setting-commands';
import { deviceLanguage, initI18n, resolveLanguage, setLanguage } from '@/platform/i18n';
import { seedFinance } from '@/trackers/finance/app/ensure-seeded';
import { DatabaseGate } from '@/ui/database-gate';
import { sheetOptions } from '@/ui/sheet-options';
import { resolveThemePreference, setThemePreference, ThemeProvider, useTheme } from '@/ui/theme';
import { ToastHost } from '@/ui/toast';
import { useReduceMotion } from '@/ui/use-reduce-motion';

// AD-12: i18n starts synchronously in the device language, so even the database error
// screen is translated; the stored `core.language` is applied once the database is up.
initI18n(deviceLanguage());

// Module seeding (AD-18), run by the gate after migrations in the same startup attempt,
// then the user's stored language, theme and currency, and whether first launch is done.
// An unknown stored language keeps the device language; an unknown stored theme follows
// the OS scheme; an absent or unknown currency keeps VND.
function seedModules() {
  seedFinance();
  const language = getSetting('core.language');
  setLanguage(resolveLanguage(language.ok ? language.value : null, deviceLanguage()));
  const theme = getSetting('core.theme');
  setThemePreference(resolveThemePreference(theme.ok ? theme.value : null));
  applyStoredCurrency();
  refreshSetupStatus();
}

// First launch shows iff `core.setupDoneAt` is absent (AD-18): only one of the two
// branches is reachable, and when the guard flips expo-router redirects to the other.
// The entry sheet and the day switcher's month picker are form sheets over Home (UX-DR34)
// that do not slide under Reduce Motion. The toast host sits above every route, so
// "Đã lưu" outlives the closed sheet.
// A foreground return checks whether the day moved on (AD-7 `onDayChange`).
function Routes() {
  useDayWatch();
  const theme = useTheme();
  const setupDone = useSetupDone();
  const reduceMotion = useReduceMotion();
  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.surfaceBase } }}>
        <Stack.Protected guard={setupDone}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="entry"
            options={{ ...sheetOptions(theme), ...(reduceMotion ? { animation: 'none' } : {}) }}
          />
          <Stack.Screen
            name="day-picker"
            options={{ ...sheetOptions(theme), ...(reduceMotion ? { animation: 'none' } : {}) }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!setupDone}>
          {/* Reached only by the launch guard, never pushed: appears in place, no entry slide. */}
          <Stack.Screen name="setup" options={{ animation: 'none' }} />
        </Stack.Protected>
      </Stack>
      <ToastHost />
    </>
  );
}

// AD-19: no route renders until the database is open, migrated and seeded.
// expo-router's own SafeAreaProvider starts without metrics on native; this one is seeded
// with the window's metrics, so `useSafeAreaInsets()` is right on the very first frame and
// nothing lays out under the status bar and then snaps down. It replaces the outer
// provider's values for the whole tree rather than adding a second source.
export default function RootLayout() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ThemeProvider>
        <DatabaseGate init={seedModules}>
          <Routes />
        </DatabaseGate>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
