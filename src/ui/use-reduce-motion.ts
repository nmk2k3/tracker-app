// The OS Reduce Motion (iOS) / Remove animations (Android) setting, live. Motion is
// treated as reduced until the OS answers, so nothing animates on a guess.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * The setting, or null until the OS answers (true if the query fails). For an entrance
 * that must decide before it shows anything, such as a stroke draw-in: it waits for the
 * answer instead of showing the drawing, then hiding it, then drawing it.
 */
export function useReduceMotionSetting(): boolean | null {
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (value) => {
        if (active) setReduced(value);
      },
      () => {
        if (active) setReduced(true);
      },
    );
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

export function useReduceMotion(): boolean {
  return useReduceMotionSetting() ?? true;
}
