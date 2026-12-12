// The foreground half of `onDayChange` (AD-7): when the app comes back to the foreground,
// the calendar checks whether the day moved on while it was away. The midnight timer
// covers the time it is open. Mounted once, by the root layout.
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { checkDayChange } from '../domain/calendar';

export function useDayWatch(): void {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkDayChange();
    });
    return () => subscription.remove();
  }, []);
}
