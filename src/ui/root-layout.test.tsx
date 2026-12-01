// AD-19 wiring of the root route: app/_layout.tsx must keep the route stack behind the
// database gate. Lives here, not in app/, so expo-router does not treat it as a route.
import { act, fireEvent, render, screen } from '@testing-library/react-native';

// eslint-disable-next-line import/no-restricted-paths -- the test of the root route itself
import RootLayout from '../../app/_layout';
import type { AppDatabase } from '../platform/db';
import { setDatabase } from '../platform/db/database';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'en-US' }] }));
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return { Stack: () => <Text testID="stack">stack</Text> };
});
jest.mock('../platform/db/expo', () => ({ startAppDatabase: jest.fn() }));

const { startAppDatabase } = jest.requireMock('../platform/db/expo') as { startAppDatabase: jest.Mock };

afterEach(() => {
  setDatabase(null);
  jest.clearAllMocks();
});

describe('RootLayout', () => {
  it('renders the Stack only once startup resolves', async () => {
    let resolve!: (db: AppDatabase) => void;
    startAppDatabase.mockReturnValueOnce(new Promise<AppDatabase>((res) => (resolve = res)));
    await render(<RootLayout />);
    expect(screen.queryByTestId('stack')).toBeNull();

    await act(async () => resolve({} as AppDatabase));
    expect(screen.getByTestId('stack')).toBeTruthy();
  });

  it('keeps the Stack hidden while startup has failed, until a retry succeeds', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    startAppDatabase.mockRejectedValueOnce(new Error('migration failed')).mockResolvedValueOnce({} as AppDatabase);
    await render(<RootLayout />);
    await act(async () => {});
    expect(screen.queryByTestId('stack')).toBeNull();
    expect(screen.getByTestId('core.dbError')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('core.dbError.retry'));
    expect(screen.getByTestId('stack')).toBeTruthy();
    consoleError.mockRestore();
  });
});
