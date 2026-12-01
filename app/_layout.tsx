// Must stay the first import: polyfills crypto.getRandomValues for uuid v7 (AD-8).
import 'react-native-get-random-values';

import { Stack } from 'expo-router';

export default function RootLayout() {
  return <Stack />;
}
