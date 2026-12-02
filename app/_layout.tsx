// Must stay the first import: polyfills crypto.getRandomValues for uuid v7 (AD-8).
import 'react-native-get-random-values';

import { Stack } from 'expo-router';

import { seedFinance } from '@/trackers/finance/app/ensure-seeded';
import { DatabaseGate } from '@/ui/database-gate';

// Module seeding (AD-18), run by the gate after migrations in the same startup attempt.
function seedModules() {
  seedFinance();
}

// AD-19: no route renders until the database is open, migrated and seeded.
export default function RootLayout() {
  return (
    <DatabaseGate init={seedModules}>
      <Stack />
    </DatabaseGate>
  );
}
