// AD-19 wiring of the root route: app/_layout.tsx must keep the route stack behind the
// database gate, and the gate must finish migrations and module seeding (AD-18) first.
// Lives here, not in app/, so expo-router does not treat it as a route.
import { act, fireEvent, render, screen } from '@testing-library/react-native';

// eslint-disable-next-line import/no-restricted-paths -- the test of the root route itself
import RootLayout from '../../app/_layout';
import { tracker } from '../core/infra/schema';
import type { AppDatabase } from '../platform/db';
import { setDatabase } from '../platform/db/database';
import { openMigratedTestDatabase, type NodeDatabase } from '../platform/db/node';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'en-US' }] }));
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return { Stack: () => <Text testID="stack">stack</Text> };
});
jest.mock('../platform/db/expo', () => ({ startAppDatabase: jest.fn() }));
// Fault injection for seeding: the real seed unless a test says otherwise.
jest.mock('../trackers/finance/app/ensure-seeded', () => {
  const actual = jest.requireActual('../trackers/finance/app/ensure-seeded');
  return { ...actual, seedFinance: jest.fn(actual.seedFinance) };
});

const { startAppDatabase } = jest.requireMock('../platform/db/expo') as { startAppDatabase: jest.Mock };
const { seedFinance } = jest.requireMock('../trackers/finance/app/ensure-seeded') as { seedFinance: jest.Mock };

let db: NodeDatabase;

beforeEach(() => {
  db = openMigratedTestDatabase();
});

afterEach(() => {
  db.$client.close();
  setDatabase(null);
  jest.clearAllMocks();
});

const financeTrackers = () => db.select().from(tracker).all().filter((t) => t.moduleKey === 'finance');

describe('RootLayout', () => {
  it('renders the Stack only once startup and seeding finish', async () => {
    let resolve!: (db: AppDatabase) => void;
    startAppDatabase.mockReturnValueOnce(new Promise<AppDatabase>((res) => (resolve = res)));
    await render(<RootLayout />);
    expect(screen.queryByTestId('stack')).toBeNull();
    expect(seedFinance).not.toHaveBeenCalled();

    await act(async () => resolve(db));
    expect(screen.getByTestId('stack')).toBeTruthy();
    expect(financeTrackers()).toEqual([expect.objectContaining({ privacy: 'private', privacyLocked: true })]);
  });

  it('keeps the Stack hidden while startup has failed, until a retry succeeds', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    startAppDatabase.mockRejectedValueOnce(new Error('migration failed')).mockResolvedValueOnce(db);
    await render(<RootLayout />);
    await act(async () => {});
    expect(screen.queryByTestId('stack')).toBeNull();
    expect(screen.getByTestId('core.dbError')).toBeTruthy();
    expect(seedFinance).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('core.dbError.retry'));
    expect(screen.getByTestId('stack')).toBeTruthy();
    expect(financeTrackers()).toHaveLength(1);
    consoleError.mockRestore();
  });

  it('shows the blocking retry screen when seeding fails, and retry re-runs seeding', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    // One call: retry after a seeding failure re-runs seeding on the database already opened.
    startAppDatabase.mockResolvedValueOnce(db);
    seedFinance.mockImplementationOnce(() => {
      throw new Error('seed failed');
    });
    await render(<RootLayout />);
    await act(async () => {});
    expect(screen.queryByTestId('stack')).toBeNull();
    expect(screen.getByTestId('core.dbError')).toBeTruthy();
    expect(financeTrackers()).toHaveLength(0);

    await fireEvent.press(screen.getByTestId('core.dbError.retry'));
    expect(screen.getByTestId('stack')).toBeTruthy();
    expect(seedFinance).toHaveBeenCalledTimes(2);
    expect(startAppDatabase).toHaveBeenCalledTimes(1);
    expect(financeTrackers()).toHaveLength(1);
    consoleError.mockRestore();
  });
});
