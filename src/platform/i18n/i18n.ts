// The i18next runtime (AD-12). Resources are bundled, so init and language changes are
// synchronous: the database error screen can render in the device language before the
// database (and the stored `core.language`) is reachable.
import { createInstance, type TOptions } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '../../../locales/en.json';
import vi from '../../../locales/vi.json';
import { type Language } from './device-language';

export const LANGUAGES: readonly Language[] = ['vi', 'en'];

/** The drawn landmarks a language can be shown with; each id has a sketch in src/ui. */
export type LandmarkId = 'one-pillar-pagoda' | 'big-ben';

/**
 * Each language's first-launch tile illustration: a landmark from a place the language
 * is spoken. Keyed by every language, so adding one without its landmark fails typecheck.
 */
export const LANGUAGE_LANDMARKS = {
  vi: 'one-pillar-pagoda',
  en: 'big-ben',
} as const satisfies Record<Language, LandmarkId>;

export const i18n = createInstance();
i18n.use(initReactI18next);

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

/** The stored `core.language` when it is a known language, else the device language. */
export function resolveLanguage(stored: string | null | undefined, device: Language): Language {
  return isLanguage(stored) ? stored : device;
}

/** Initialises i18next synchronously; a later call only switches the language. */
export function initI18n(language: Language): void {
  if (i18n.isInitialized) {
    setLanguage(language);
    return;
  }
  void i18n.init({
    lng: language,
    fallbackLng: 'en',
    supportedLngs: [...LANGUAGES],
    resources: { vi: { translation: vi }, en: { translation: en } },
    initAsync: false,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
    returnNull: false,
  });
}

export function setLanguage(language: Language): void {
  void i18n.changeLanguage(language);
}

/** The active language; English until `initI18n` runs. */
export function currentLanguage(): Language {
  return isLanguage(i18n.language) ? i18n.language : 'en';
}

/**
 * Translates in a given language without changing the active one (pure formatting).
 * Before `initI18n`, it initialises in the current (default) language, never `language`.
 */
export function translate(language: Language, key: string, options: TOptions = {}): string {
  if (!i18n.isInitialized) initI18n(currentLanguage());
  return i18n.getFixedT(language)(key, options);
}
