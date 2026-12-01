import { getLocales } from 'expo-localization';

import { deviceLanguage, languageForLocale } from './device-language';

jest.mock('expo-localization', () => ({ getLocales: jest.fn() }));

const mockLocale = (languageTag: string) =>
  (getLocales as jest.Mock).mockReturnValue([{ languageTag, languageCode: languageTag.slice(0, 2) }]);

describe('languageForLocale (AD-12)', () => {
  it.each([
    ['vi-VN', 'vi'],
    ['vi', 'vi'],
    ['VI-vn', 'vi'],
    ['en-US', 'en'],
    ['fr-FR', 'en'],
    ['', 'en'],
    [undefined, 'en'],
    [null, 'en'],
  ])('%s → %s', (tag, language) => {
    expect(languageForLocale(tag)).toBe(language);
  });
});

describe('deviceLanguage', () => {
  it.each([
    ['vi-VN', 'vi'],
    ['en-US', 'en'],
    ['fr-FR', 'en'],
  ])('uses the first device locale %s → %s', (tag, language) => {
    mockLocale(tag);
    expect(deviceLanguage()).toBe(language);
  });
});
