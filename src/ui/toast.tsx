// DESIGN.md toast (UX-DR33): a short confirmation at the bottom, above the tab bar, in
// `ink-primary` with `surface-base` text and `md` corners, gone after 2 s and announced to
// screen readers. One host, mounted once at the root; `showToast` works from anywhere and
// a new toast replaces the current one. It takes no touches (no action in this story).
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, Platform, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from './theme';
import { useReduceMotion } from './use-reduce-motion';

export const TOAST_DURATION_MS = 2000;
export const TOAST_FADE_MS = 150;
const FADE_MS = TOAST_FADE_MS;
/** The native tab bar's height above the bottom inset (Material 3 80dp, iOS 49pt). */
export const TAB_BAR_HEIGHT = Platform.OS === 'ios' ? 49 : 80;

type Toast = { id: number; message: string };

let current: Toast | null = null;
let nextId = 1;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function publish(next: Toast | null) {
  current = next;
  for (const listener of listeners) listener();
}

/** Shows `message` for 2 s and announces it to assistive tech. */
export function showToast(message: string): void {
  if (timer) clearTimeout(timer);
  const toast = { id: nextId++, message };
  publish(toast);
  AccessibilityInfo.announceForAccessibility(message);
  timer = setTimeout(() => {
    timer = null;
    if (current?.id === toast.id) publish(null);
  }, TOAST_DURATION_MS);
}

/** Clears any toast without waiting (tests). */
export function resetToasts(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  publish(null);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const read = () => current;

export function ToastHost() {
  const toast = useSyncExternalStore(subscribe, read, read);
  const { colors, radius, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(1));
  // The toast on screen outlives the store's toast by the fade out, so it leaves the way it
  // came in instead of blinking off: keep the last toast until its fade out has finished.
  const [last, setLast] = useState<Toast | null>(toast);
  if (toast && toast !== last) setLast(toast);
  const [faded, setFaded] = useState<Toast | null>(null);
  const shown = toast ?? (reduceMotion || faded === last ? null : last);

  // A short fade in and out as feedback; neither under Reduce Motion.
  useEffect(() => {
    if (toast) {
      if (reduceMotion) {
        opacity.setValue(1);
        return;
      }
      opacity.setValue(0);
      Animated.timing(opacity, { toValue: 1, duration: FADE_MS, useNativeDriver: true }).start();
      return;
    }
    if (reduceMotion || !last) return;
    Animated.timing(opacity, { toValue: 0, duration: FADE_MS, useNativeDriver: true }).start(({ finished }) => {
      // A newer toast interrupts the fade; only a finished fade removes the old one.
      if (finished) setFaded(last);
    });
  }, [toast, last, reduceMotion, opacity]);

  if (!shown) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: spacing.margin,
        right: spacing.margin,
        bottom: insets.bottom + TAB_BAR_HEIGHT + spacing[4],
        alignItems: 'center',
      }}
      testID="toast"
    >
      <Animated.View
        style={{
          opacity,
          maxWidth: '100%',
          backgroundColor: colors.inkPrimary,
          borderRadius: radius.md,
          paddingHorizontal: spacing[4],
          paddingVertical: spacing[3],
        }}
        testID="toast.body"
      >
        <Text style={[typography.label, { color: colors.surfaceBase }]} testID="toast.message">
          {shown.message}
        </Text>
      </Animated.View>
    </View>
  );
}
