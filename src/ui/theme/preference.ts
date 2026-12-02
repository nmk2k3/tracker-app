// `core.theme` (AD-9): `light` or `dark` overrides the OS scheme; `system`, absent or
// any unknown value follows it. The resolved preference lives in memory for the app's
// lifetime and is set once the database is up (app/_layout).
import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

import type { ColorScheme } from './tokens';

export type ThemePreference = 'system' | ColorScheme;

export function resolveThemePreference(stored: string | null | undefined): ThemePreference {
  return stored === 'light' || stored === 'dark' ? stored : 'system';
}

/** The scheme to draw: an explicit preference wins, otherwise the OS scheme (light when unknown). */
export function resolveColorScheme(preference: ThemePreference, os: string | null | undefined): ColorScheme {
  if (preference !== 'system') return preference;
  return os === 'dark' ? 'dark' : 'light';
}

let current: ThemePreference = 'system';
const listeners = new Set<() => void>();

/**
 * Applies the preference to React context and to native UI (status bar, window,
 * keyboard, alerts, native sheets): an explicit scheme overrides the OS, `system`
 * removes the override. Called only once the database is up, so the database error
 * screen, which renders before that, always follows the OS.
 */
export function setThemePreference(preference: ThemePreference) {
  Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
  if (preference === current) return;
  current = preference;
  for (const listener of listeners) listener();
}

export function getThemePreference(): ThemePreference {
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, getThemePreference, getThemePreference);
}
