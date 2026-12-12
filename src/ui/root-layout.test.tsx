// AD-19 wiring of the root route: app/_layout.tsx must keep the route stack behind the
// database gate, and the gate must finish migrations and module seeding (AD-18) first.
// Lives here, not in app/, so expo-router does not treat it as a route.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, type AppStateStatus } from 'react-native';

// eslint-disable-next-line import/no-restricted-paths -- the test of the root route itself
import RootLayout from '../../app/_layout';
import { setting, tracker } from '../core/infra/schema';
import type { AppDatabase } from '../platform/db';
import { setDatabase } from '../platform/db/database';
import { newId, nowIso } from '../platform/db/ids';
import { openMigratedTestDatabase, type NodeDatabase } from '../platform/db/node';
import { appCurrencyCode, configureFormat } from '../platform/format';
import { currentLanguage, i18n } from '../platform/i18n';
import { resetSetupStatus } from '../core/app/app-settings';
import { checkDayChange, setClock, today } from '../core/domain/calendar';
import { useStickyDate } from '../trackers/finance/ui/sticky-date';
import { sheetOptions } from './sheet-options';
import { resetToasts, showToast } from './toast';
import { getThemePreference, setThemePreference, themeFor } from './theme';

let mockDeviceTag = 'en-US';
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: mockDeviceTag }] }));
// The native module supplies the window metrics on a device; Jest has none, so give the
// root provider a phone's (status bar 47, home indicator 34).
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  initialWindowMetrics: {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 47, left: 0, right: 0, bottom: 34 },
  },
}));
// The OS scheme is light throughout.
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => 'light' }));
let mockStackOptions: { contentStyle?: { backgroundColor?: string } } | undefined;
const mockScreenOptions: Record<string, unknown> = {};
// The Stack renders only the screens whose Protected guard is true, as expo-router does.
jest.mock('expo-router', () => {
  const { Text, View } = jest.requireActual('react-native');
  const Stack = ({ screenOptions, children }: { screenOptions: typeof mockStackOptions; children: unknown }) => {
    mockStackOptions = screenOptions;
    return (
      <View testID="stack">
        <Text>stack</Text>
        {children}
      </View>
    );
  };
  Stack.Protected = function Protected({ guard, children }: { guard: boolean; children: unknown }) {
    return guard ? children : null;
  };
  Stack.Screen = function Screen({ name, options }: { name: string; options?: unknown }) {
    mockScreenOptions[name] = options;
    return <Text testID={`screen.${name}`}>{name}</Text>;
  };
  return { Stack };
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
  mockDeviceTag = 'en-US';
  setThemePreference('system');
  configureFormat({ currency: 'VND' });
  resetSetupStatus();
  db.$client.close();
  setDatabase(null);
  jest.clearAllMocks();
});

const storeSetting = (key: string, value: string) => {
  const now = nowIso();
  db.insert(setting).values({ id: newId(), key, value, createdAt: now, updatedAt: now }).run();
};
const storeLanguage = (value: string) => storeSetting('core.language', value);

const financeTrackers = () =>
  db
    .select()
    .from(tracker)
    .all()
    .filter((t) => t.moduleKey === 'finance');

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

  // AD-12: i18n runs in the device language from module load, then the stored language wins.
  it('initialises i18n in the device language before the gate runs', () => {
    expect(i18n.isInitialized).toBe(true);
    expect(currentLanguage()).toBe('en');
  });

  it.each([
    ['vi-VN', 'en', 'en'],
    ['en-US', 'vi', 'vi'],
    ['vi-VN', 'fr', 'vi'],
    ['en-US', null, 'en'],
  ])(
    'on a %s device with stored core.language %s, the UI language is %s after startup',
    async (tag, stored, expected) => {
      mockDeviceTag = tag;
      if (stored) storeLanguage(stored);
      startAppDatabase.mockResolvedValueOnce(db);
      await render(<RootLayout />);
      await act(async () => {});
      expect(screen.getByTestId('stack')).toBeTruthy();
      expect(currentLanguage()).toBe(expected);
    },
  );

  it.each([
    ['dark', 'dark'],
    ['light', 'light'],
    ['system', 'system'],
    ['sepia', 'system'],
    [null, 'system'],
  ])('applies stored core.theme %p as the %s preference after seeding', async (stored, expected) => {
    if (stored) storeSetting('core.theme', stored);
    let resolve!: (db: AppDatabase) => void;
    startAppDatabase.mockReturnValueOnce(new Promise<AppDatabase>((res) => (resolve = res)));
    await render(<RootLayout />);
    expect(getThemePreference()).toBe('system');
    await act(async () => resolve(db));
    expect(screen.getByTestId('stack')).toBeTruthy();
    expect(getThemePreference()).toBe(expected);
  });

  it.each([
    ['dark', '#1A1917'],
    ['system', '#FBF8F1'],
  ])('on a light OS, stored core.theme %s reaches screens as background %s', async (stored, background) => {
    storeSetting('core.theme', stored);
    startAppDatabase.mockResolvedValueOnce(db);
    await render(<RootLayout />);
    await act(async () => {});
    expect(screen.getByTestId('stack')).toBeTruthy();
    expect(mockStackOptions?.contentStyle?.backgroundColor).toBe(background);
  });

  // AD-18: first launch shows iff core.setupDoneAt is absent; AD-5: the stored currency formats money.
  it('routes to setup on first open, with nothing stored and VND formatting', async () => {
    startAppDatabase.mockResolvedValueOnce(db);
    await render(<RootLayout />);
    await act(async () => {});
    expect(screen.getByTestId('screen.setup')).toBeTruthy();
    // Reached only by the launch guard: it appears in place, without the stack's entry slide.
    expect(mockScreenOptions.setup).toEqual({ animation: 'none' });
    // The tree sits under a provider seeded with the window metrics, so insets exist on the first frame.
    expect(screen.getByTestId('stack')).toBeTruthy();
    expect(screen.queryByTestId('screen.(tabs)')).toBeNull();
    expect(appCurrencyCode()).toBe('VND');
    expect(db.select().from(setting).all()).toEqual([]);
  });

  it('on a second launch, goes to Home and applies the stored currency', async () => {
    storeSetting('core.currency', '{"code":"USD","exponent":2}');
    storeSetting('core.setupDoneAt', '2026-12-03T02:00:00.000Z');
    startAppDatabase.mockResolvedValueOnce(db);
    await render(<RootLayout />);
    await act(async () => {});
    expect(screen.getByTestId('screen.(tabs)')).toBeTruthy();
    expect(screen.queryByTestId('screen.setup')).toBeNull();
    expect(appCurrencyCode()).toBe('USD');
  });

  it('after setup, registers the entry sheet as a form sheet that does not slide under Reduce Motion', async () => {
    storeSetting('core.setupDoneAt', '2026-12-03T02:00:00.000Z');
    startAppDatabase.mockResolvedValueOnce(db);
    await render(<RootLayout />);
    await act(async () => {});
    expect(screen.getByTestId('screen.entry')).toBeTruthy();
    // Motion counts as reduced until the OS answers; jest-expo answers false.
    expect(mockScreenOptions.entry).toEqual({ ...sheetOptions(themeFor('light')) });
  });

  it('with Reduce Motion on, the entry sheet appears without sliding', async () => {
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(true);
    storeSetting('core.setupDoneAt', '2026-12-03T02:00:00.000Z');
    startAppDatabase.mockResolvedValueOnce(db);
    await render(<RootLayout />);
    await act(async () => {});
    expect(mockScreenOptions.entry).toEqual({ ...sheetOptions(themeFor('light')), animation: 'none' });
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(false);
  });

  it('mounts the toast host at the root, so a toast shows over every route', async () => {
    storeSetting('core.setupDoneAt', '2026-12-03T02:00:00.000Z');
    startAppDatabase.mockResolvedValueOnce(db);
    await render(<RootLayout />);
    await act(async () => {});
    expect(screen.queryByTestId('toast.message')).toBeNull();
    await act(async () => showToast('Đã lưu'));
    expect(screen.getByTestId('toast.message')).toHaveTextContent('Đã lưu');
    await act(async () => resetToasts());
  });

  it('after setup, a foreground return on a new day resets the sticky date (useDayWatch)', async () => {
    let now = new Date(2026, 11, 6, 22, 0);
    setClock(() => now);
    checkDayChange();
    // jest-expo mocks AppState; its calls hold the handlers the app registered.
    const handlers = () =>
      jest
        .mocked(AppState.addEventListener)
        .mock.calls.filter(([type]) => type === 'change')
        .map(([, listener]) => listener as (state: AppStateStatus) => void);
    try {
      storeSetting('core.setupDoneAt', '2026-12-03T02:00:00.000Z');
      startAppDatabase.mockResolvedValueOnce(db);
      await render(<RootLayout />);
      await act(async () => {});
      await act(async () => useStickyDate.getState().select('2026-12-05'));
      now = new Date(2026, 11, 7, 8, 0);
      await act(async () => {
        for (const handler of handlers()) handler('active');
      });
      expect(useStickyDate.getState().date).toBe(today());
      expect(today()).toBe('2026-12-07');
    } finally {
      setClock(null);
    }
  });

  it('keeps the entry sheet unreachable before setup', async () => {
    startAppDatabase.mockResolvedValueOnce(db);
    await render(<RootLayout />);
    await act(async () => {});
    expect(screen.queryByTestId('screen.entry')).toBeNull();
  });
});
