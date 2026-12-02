// AD-19 gate: no route renders until the database is ready; failure blocks with retry.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import type { AppDatabase } from '../platform/db';
import { setDatabase } from '../platform/db/database';
import { DatabaseGate } from './database-gate';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'en-US' }] }));
// The device driver is never started here: every test passes its own `start`.
jest.mock('../platform/db/expo', () => ({ startAppDatabase: jest.fn() }));

function deferred() {
  let resolve!: (db: AppDatabase) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<AppDatabase>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const routes = <Text testID="routes">routes</Text>;

afterEach(() => setDatabase(null));

describe('DatabaseGate', () => {
  it('renders nothing while loading and the routes once ready', async () => {
    const pending = deferred();
    await render(<DatabaseGate start={() => pending.promise}>{routes}</DatabaseGate>);
    expect(screen.toJSON()).toBeNull();

    await act(async () => pending.resolve({} as AppDatabase));
    expect(screen.getByTestId('routes')).toBeTruthy();
  });

  it('shows the blocking error screen on failure, no routes, and retry re-runs startup', async () => {
    const start = jest
      .fn<Promise<AppDatabase>, []>()
      .mockRejectedValueOnce(new Error('migration failed'))
      .mockResolvedValueOnce({} as AppDatabase);
    await render(<DatabaseGate start={start}>{routes}</DatabaseGate>);
    await act(async () => {});

    expect(screen.getByTestId('core.dbError')).toBeTruthy();
    expect(screen.queryByTestId('routes')).toBeNull();

    await fireEvent.press(screen.getByTestId('core.dbError.retry'));
    expect(screen.getByTestId('routes')).toBeTruthy();
    expect(start).toHaveBeenCalledTimes(2);
  });

  it.each([
    [true, 1],
    [false, 0],
  ])('logs the startup error only in development (__DEV__ = %s)', async (dev, logs) => {
    const globals = globalThis as { __DEV__?: boolean };
    const originalDev = globals.__DEV__;
    globals.__DEV__ = dev;
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const error = new Error('migration failed');
      await render(<DatabaseGate start={() => Promise.reject(error)}>{routes}</DatabaseGate>);
      await act(async () => {});
      expect(screen.getByTestId('core.dbError')).toBeTruthy();
      expect(consoleError).toHaveBeenCalledTimes(logs);
      if (logs) expect(consoleError).toHaveBeenCalledWith('Database startup failed', error);
    } finally {
      consoleError.mockRestore();
      globals.__DEV__ = originalDev;
    }
  });

  it('uses the device startup routine by default', async () => {
    const { startAppDatabase } = jest.requireMock('../platform/db/expo');
    startAppDatabase.mockResolvedValueOnce({} as AppDatabase);
    await render(<DatabaseGate>{routes}</DatabaseGate>);
    await act(async () => {});
    expect(startAppDatabase).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('routes')).toBeTruthy();
  });
});
