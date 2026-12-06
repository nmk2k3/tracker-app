// platform/i18n public API (AD-12).
import { useTranslation } from 'react-i18next';

export { deviceLanguage, languageForLocale, type Language } from './device-language';
export { currentLanguage, i18n, initI18n, isLanguage, LANGUAGES, resolveLanguage, setLanguage, translate } from './i18n';

/** The translate function for the active language; re-renders on a language change. */
export function useT() {
  return useTranslation().t;
}
