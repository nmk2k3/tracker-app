// AD-12: app/_layout initialises i18n with the device language at module load, so when
// the database fails before `core.language` is readable, the error screen is in that
// language. Its own file so `_layout` loads with a vi device locale.
import { act, render, screen } from '@testing-library/react-native';

// eslint-disable-next-line import/no-restricted-paths -- the test of the root route itself
import RootLayout from '../../app/_layout';
import vi from '../../locales/vi.json';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  const Stack = () => <Text testID="stack">stack</Text>;
  Stack.Protected = function Protected() {
    return null;
  };
  Stack.Screen = function Screen() {
    return null;
  };
  return { Stack };
});
jest.mock('../platform/db/expo', () => ({
  startAppDatabase: jest.fn(() => Promise.reject(new Error('cannot open'))),
}));

it('shows the database error screen in the vi device language', async () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  await render(<RootLayout />);
  await act(async () => {});
  expect(screen.getByText(vi.core.dbError.title)).toBeTruthy();
  expect(screen.getByRole('button', { name: vi.core.dbError.retry })).toBeTruthy();
  expect(screen.queryByTestId('stack')).toBeNull();
  consoleError.mockRestore();
});
