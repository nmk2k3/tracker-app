import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { getLocales } from 'expo-localization';

import en from '../../locales/en.json';
import vi from '../../locales/vi.json';
import { deviceLanguage, initI18n } from '../platform/i18n';
import { DatabaseErrorScreen } from './database-error-screen';
import { setThemePreference, ThemeProvider } from './theme';

jest.mock('expo-localization', () => ({ getLocales: jest.fn() }));
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));
const useColorScheme = jest.requireMock('react-native/Libraries/Utilities/useColorScheme').default as jest.Mock;

const mockLocale = (languageTag: string) => (getLocales as jest.Mock).mockReturnValue([{ languageTag }]);

describe('DatabaseErrorScreen', () => {
  it.each([
    ['vi-VN', vi],
    ['en-US', en],
    ['fr-FR', en],
  ])('shows the %s device locale strings from i18next', async (tag, strings) => {
    mockLocale(tag);
    initI18n(deviceLanguage());
    await render(<DatabaseErrorScreen onRetry={() => {}} />);
    expect(screen.getByText(strings.core.dbError.title)).toBeTruthy();
    expect(screen.getByText(strings.core.dbError.body)).toBeTruthy();
    expect(screen.getByRole('button', { name: strings.core.dbError.retry })).toBeTruthy();
  });

  it('calls onRetry when retry is pressed', async () => {
    mockLocale('en-US');
    initI18n(deviceLanguage());
    const onRetry = jest.fn();
    await render(<DatabaseErrorScreen onRetry={onRetry} />);
    await fireEvent.press(screen.getByTestId('core.dbError.retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['light', 'dark', '#FBF8F1', '#2F5D8A'],
    ['dark', 'light', '#1A1917', '#8DB4DB'],
  ])('follows the %s OS scheme even when the stored preference is %s', async (os, preference, base, accent) => {
    mockLocale('en-US');
    initI18n(deviceLanguage());
    useColorScheme.mockReturnValue(os);
    setThemePreference(preference as 'light' | 'dark');
    await render(
      <ThemeProvider>
        <DatabaseErrorScreen onRetry={() => {}} />
      </ThemeProvider>,
    );
    expect(StyleSheet.flatten(screen.getByTestId('core.dbError').props.style).backgroundColor).toBe(base);
    const retry = screen.getByTestId('core.dbError.retry');
    expect(StyleSheet.flatten(retry.props.style)).toMatchObject({ backgroundColor: accent, minHeight: 48 });
    await act(async () => fireEvent(retry, 'focus', { nativeEvent: {} }));
    expect(StyleSheet.flatten(screen.getByTestId('core.dbError.retry').props.style).outlineColor).toBe(accent);
    setThemePreference('system');
  });
});
