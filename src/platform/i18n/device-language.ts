import { getLocales } from 'expo-localization';

export type Language = 'vi' | 'en';

/** AD-12: Vietnamese if the locale tag starts with `vi`, English otherwise. */
export function languageForLocale(tag: string | null | undefined): Language {
  return tag?.toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

/** The language for the device's preferred locale. */
export function deviceLanguage(): Language {
  return languageForLocale(getLocales()[0]?.languageTag);
}
