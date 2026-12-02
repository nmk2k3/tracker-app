// Must stay the first import: polyfills crypto.getRandomValues for uuid v7 (AD-8).
import 'react-native-get-random-values';

import { Stack } from 'expo-router';

import { getSetting } from '@/core/app/setting-commands';
import { deviceLanguage, initI18n, resolveLanguage, setLanguage } from '@/platform/i18n';
import { seedFinance } from '@/trackers/finance/app/ensure-seeded';
import { DatabaseGate } from '@/ui/database-gate';

// AD-12: i18n starts synchronously in the device language, so even the database error
// screen is translated; the stored `core.language` is applied once the database is up.
initI18n(deviceLanguage());

// Module seeding (AD-18), run by the gate after migrations in the same startup attempt,
// then the user's stored language. An unknown stored value keeps the device language.
function seedModules() {
  seedFinance();
  const stored = getSetting('core.language');
  setLanguage(resolveLanguage(stored.ok ? stored.value : null, deviceLanguage()));
}

// AD-19: no route renders until the database is open, migrated and seeded.
export default function RootLayout() {
  return (
    <DatabaseGate init={seedModules}>
      <Stack />
    </DatabaseGate>
  );
}
