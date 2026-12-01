// Must stay the first import: polyfills crypto.getRandomValues for uuid v7 (AD-8).
import 'react-native-get-random-values';

import { Stack } from 'expo-router';

import { DatabaseGate } from '@/ui/database-gate';

// AD-19: no route renders until the database is open and migrated.
export default function RootLayout() {
  return (
    <DatabaseGate>
      <Stack />
    </DatabaseGate>
  );
}
