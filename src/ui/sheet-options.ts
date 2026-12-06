// UX-DR34: the one presentation every bottom sheet route uses (entry sheet, transfer
// sheet, wallet form, …): a native form sheet sized to its content, with a grabber,
// `lg` top corners and the raised surface. Pass to `<Stack.Screen options={…} />`.
import type { NativeStackNavigationOptions } from 'expo-router';

import type { Theme } from './theme';

export function sheetOptions(
  theme: Theme,
  detents: NativeStackNavigationOptions['sheetAllowedDetents'] = 'fitToContents',
): NativeStackNavigationOptions {
  return {
    presentation: 'formSheet',
    headerShown: false,
    sheetAllowedDetents: detents,
    sheetGrabberVisible: true,
    sheetCornerRadius: theme.radius.lg,
    contentStyle: { backgroundColor: theme.colors.surfaceRaised },
  };
}
