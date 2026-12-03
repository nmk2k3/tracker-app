import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { applyStoredCurrency, refreshSetupStatus } from '@/core/app/app-settings';
import { SetupFlow } from '@/trackers/finance/ui/setup/setup-flow';
import { DotGridCanvas } from '@/ui/dot-grid-canvas';

// First launch (UX-DR26, AD-18). Reachable only while `core.setupDoneAt` is absent (the
// root layout's guard). Once setup completes, the stored currency drives formatting and
// the guard flips, which takes the user to Home.
function finishSetup() {
  applyStoredCurrency();
  refreshSetupStatus();
}

export default function Setup() {
  return (
    <DotGridCanvas>
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.page}>
        <SetupFlow onDone={finishSetup} />
      </SafeAreaView>
    </DotGridCanvas>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
