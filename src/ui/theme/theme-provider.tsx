// UX-DR1–3: one theme object for the tree, resolved from the OS scheme and `core.theme`.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { resolveColorScheme, useThemePreference, type ThemePreference } from './preference';
import { colors, focusRing, pressed, radius, spacing, typography, type ColorScheme, type ColorTokens } from './tokens';

export type Theme = {
  scheme: ColorScheme;
  colors: ColorTokens;
  typography: typeof typography;
  spacing: typeof spacing;
  radius: typeof radius;
  focusRing: typeof focusRing;
  pressed: typeof pressed;
};

const themes: Record<ColorScheme, Theme> = {
  light: { scheme: 'light', colors: colors.light, typography, spacing, radius, focusRing, pressed },
  dark: { scheme: 'dark', colors: colors.dark, typography, spacing, radius, focusRing, pressed },
};

export function themeFor(scheme: ColorScheme): Theme {
  return themes[scheme];
}

const ThemeContext = createContext<Theme | null>(null);

/** `preference` defaults to the stored preference applied with `setThemePreference`. */
export function ThemeProvider({ children, preference }: { children: ReactNode; preference?: ThemePreference }) {
  const stored = useThemePreference();
  const os = useColorScheme();
  const scheme = resolveColorScheme(preference ?? stored, os);
  const theme = useMemo(() => themeFor(scheme), [scheme]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** The OS scheme only, ignoring `core.theme`: for screens that render before the database. */
export function useOsTheme(): Theme {
  return themeFor(resolveColorScheme('system', useColorScheme()));
}

/** The provider's theme; outside a provider, the OS scheme. */
export function useTheme(): Theme {
  const provided = useContext(ThemeContext);
  const os = useOsTheme();
  return provided ?? os;
}
