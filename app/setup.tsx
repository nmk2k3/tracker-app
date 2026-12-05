import { StatusBar, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { applyStoredCurrency, refreshSetupStatus } from '@/core/app/app-settings';
import { SetupFlow } from '@/trackers/finance/ui/setup/setup-flow';
import { DotGridCanvas } from '@/ui/dot-grid-canvas';
import { useTheme } from '@/ui/theme';

// First launch (UX-DR26, AD-18). Reachable only while `core.setupDoneAt` is absent (the
// root layout's guard). Once setup completes, the stored currency drives formatting and
// the guard flips, which takes the user to Home.
function finishSetup() {
  applyStoredCurrency();
  refreshSetupStatus();
}

export default function Setup() {
  const { scheme } = useTheme();
  return (
    <DotGridCanvas>
      {/* Dark icons on paper, light on ink: the default would be white on cream on Android. */}
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.page}>
        <SetupFlow onDone={finishSetup} />
      </SafeAreaView>
    </DotGridCanvas>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
