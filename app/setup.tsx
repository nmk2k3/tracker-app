import { StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
  // Insets as padding from the first render (the root provider is seeded with the window
  // metrics), not a native SafeAreaView, which on Android applies them only after the
  // first layout and lets the first frame sit under the status bar.
  const insets = useSafeAreaInsets();
  return (
    <DotGridCanvas>
      {/* Dark icons on paper, light on ink: the default would be white on cream on Android. */}
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <View
        style={[
          styles.page,
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}
        testID="setup.page"
      >
        <SetupFlow onDone={finishSetup} />
      </View>
    </DotGridCanvas>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
