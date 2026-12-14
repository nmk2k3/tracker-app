// DESIGN.md tokens (UX-DR1–3, AD-14). These are the only colors, type styles and layout
// constants new UI code may use, and the only place a font family is named.
import type { TextStyle } from 'react-native';

export type ColorScheme = 'light' | 'dark';

export type ColorTokens = {
  surfaceBase: string;
  surfaceRaised: string;
  surfaceSunken: string;
  inkPrimary: string;
  inkSecondary: string;
  inkDisabled: string;
  borderHairline: string;
  dotGrid: string;
  accent: string;
  onAccent: string;
  income: string;
  expense: string;
  transfer: string;
  emptyDay: string;
  emptyDayFill: string;
  focusRing: string;
  danger: string;
  accentFill: string;
  incomeFill: string;
  expenseFill: string;
  highlight: string;
};

/** Light is paper, dark is ink on the same structure; every token has both values. */
export const colors: Record<ColorScheme, ColorTokens> = {
  light: {
    surfaceBase: '#FBF8F1',
    surfaceRaised: '#FFFFFF',
    surfaceSunken: '#F3EEE3',
    inkPrimary: '#1F1D1A',
    inkSecondary: '#5F584D',
    inkDisabled: '#A8A091',
    borderHairline: '#E6E0D4',
    dotGrid: '#D6CEBE',
    accent: '#2F5D8A',
    onAccent: '#FFFFFF',
    income: '#2E7451',
    expense: '#A8402F',
    transfer: '#5F584D',
    emptyDay: '#B7791F',
    emptyDayFill: '#FBEFD9',
    focusRing: '#2F5D8A',
    danger: '#A8402F',
    accentFill: '#E1EAF3',
    incomeFill: '#DEEFE4',
    expenseFill: '#F7E1DC',
    highlight: '#F9E08B',
  },
  dark: {
    surfaceBase: '#1A1917',
    surfaceRaised: '#24221F',
    surfaceSunken: '#141311',
    inkPrimary: '#EFEAE0',
    inkSecondary: '#A59E92',
    inkDisabled: '#5E5950',
    borderHairline: '#34312C',
    dotGrid: '#3A3631',
    accent: '#8DB4DB',
    onAccent: '#10202F',
    income: '#74C69D',
    expense: '#EE9585',
    transfer: '#A59E92',
    emptyDay: '#E0AE5C',
    emptyDayFill: '#3A2E1A',
    focusRing: '#8DB4DB',
    danger: '#EE9585',
    accentFill: '#22303D',
    incomeFill: '#1D3328',
    expenseFill: '#3B2420',
    highlight: '#3E4F63',
  },
};

// The family name `Inter` is set by the expo-font config plugin on both platforms
// (object form on Android); weights 400/500/600 are the only ones embedded.
const INTER = 'Inter';
const TABULAR: TextStyle['fontVariant'] = ['tabular-nums'];

export type TypographyRole = 'amountDisplay' | 'title' | 'body' | 'amount' | 'label' | 'meta' | 'numpad' | 'tabLabel';

/** Sizes scale with the OS font-size setting (React Native's default `allowFontScaling`). */
export const typography = {
  amountDisplay: {
    fontFamily: INTER,
    fontSize: 34,
    fontWeight: '600',
    lineHeight: 40,
    letterSpacing: -0.5,
    fontVariant: TABULAR,
  },
  title: { fontFamily: INTER, fontSize: 20, fontWeight: '600', lineHeight: 28 },
  body: { fontFamily: INTER, fontSize: 16, fontWeight: '400', lineHeight: 24 },
  amount: { fontFamily: INTER, fontSize: 16, fontWeight: '500', lineHeight: 24, fontVariant: TABULAR },
  label: { fontFamily: INTER, fontSize: 14, fontWeight: '500', lineHeight: 20 },
  meta: { fontFamily: INTER, fontSize: 12, fontWeight: '400', lineHeight: 16 },
  numpad: { fontFamily: INTER, fontSize: 24, fontWeight: '500', lineHeight: 32, fontVariant: TABULAR },
  /** Native tab-bar labels: meta size and line height at weight 500. */
  tabLabel: { fontFamily: INTER, fontSize: 12, fontWeight: '500', lineHeight: 16 },
} as const satisfies Record<TypographyRole, TextStyle>;

/** 4px scale plus the named layout constants. */
export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 24,
  6: 32,
  7: 48,
  margin: 16,
  dotGridPitch: 16,
  tapMin: 48,
} as const;

export const radius = {
  sm: 6,
  md: 12,
  lg: 20,
  full: 9999,
} as const;

/** The focus outline every interactive element shows (DESIGN.md → Focus). */
export const focusRing = { width: 2, offset: 2 } as const;

/** Press feedback on tap targets. */
export const pressed = { opacity: 0.6 } as const;
