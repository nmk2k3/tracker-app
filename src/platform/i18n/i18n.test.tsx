import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import en from '../../../locales/en.json';
import vi from '../../../locales/vi.json';
import { currentLanguage, i18n, initI18n, resolveLanguage, setLanguage, translate, useT } from './index';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'en-US' }] }));

describe('resolveLanguage (AD-12)', () => {
  it.each([
    ['en', 'vi', 'en'],
    ['vi', 'en', 'vi'],
    [null, 'vi', 'vi'],
    [undefined, 'en', 'en'],
    ['fr', 'vi', 'vi'],
    ['', 'en', 'en'],
  ] as const)('stored %s on a %s device → %s', (stored, device, expected) => {
    expect(resolveLanguage(stored, device)).toBe(expected);
  });
});

describe('i18n runtime', () => {
  it('is English before init, and translate() initialises on first use', () => {
    expect(i18n.isInitialized).toBeFalsy();
    expect(currentLanguage()).toBe('en');
    expect(translate('vi', 'core.dbError.retry')).toBe(vi.core.dbError.retry);
    expect(i18n.isInitialized).toBe(true);
    // Formatting in vi must not make vi the UI language.
    expect(currentLanguage()).toBe('en');
    expect(i18n.t('core.dbError.retry')).toBe(en.core.dbError.retry);
  });

  it('initialises synchronously and switches language synchronously', () => {
    initI18n('vi');
    expect(currentLanguage()).toBe('vi');
    expect(i18n.t('core.dbError.title')).toBe(vi.core.dbError.title);
    setLanguage('en');
    expect(currentLanguage()).toBe('en');
    expect(i18n.t('core.dbError.title')).toBe(en.core.dbError.title);
    initI18n('vi');
    expect(currentLanguage()).toBe('vi');
  });

  it('returns the key for a missing key', () => {
    initI18n('vi');
    expect(i18n.t('core.doesNotExist')).toBe('core.doesNotExist');
    setLanguage('en');
    expect(i18n.t('core.doesNotExist')).toBe('core.doesNotExist');
  });

  it('translates in a fixed language without changing the active one', () => {
    initI18n('en');
    expect(translate('vi', 'core.dbError.retry')).toBe(vi.core.dbError.retry);
    expect(currentLanguage()).toBe('en');
  });

  it('resolves plural keys with _one/_other', () => {
    expect(translate('en', 'core.money.currency.USD', { count: 1 })).toBe('US dollar');
    expect(translate('en', 'core.money.currency.USD', { count: 2 })).toBe('US dollars');
    expect(translate('vi', 'core.money.currency.USD', { count: 1 })).toBe('đô la Mỹ');
  });

  it('useT re-renders components on a language change', async () => {
    initI18n('en');
    function Title() {
      const t = useT();
      return <Text>{t('core.dbError.title')}</Text>;
    }
    await render(<Title />);
    expect(screen.getByText(en.core.dbError.title)).toBeTruthy();
    await act(async () => setLanguage('vi'));
    expect(screen.getByText(vi.core.dbError.title)).toBeTruthy();
  });
});
