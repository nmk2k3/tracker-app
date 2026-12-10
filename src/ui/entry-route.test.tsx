// app/entry.tsx (CAP-1, UX-DR34): a save closes the sheet through the router, going back
// when there is history and replacing it with Home when opened by a deep link or cold start.
// Lives here, not in app/, so expo-router does not treat it as a route.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// eslint-disable-next-line import/no-restricted-paths -- the test of the entry route itself
import EntryRoute from '../../app/entry';
import { setClock } from '../core/domain/calendar';
import { setDatabase } from '../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../platform/db/node';
import { initI18n } from '../platform/i18n';
import { completeSetup } from '../trackers/finance/app/complete-setup';
import { seedFinance } from '../trackers/finance/app/ensure-seeded';
import { useStickyDate } from '../trackers/finance/ui/sticky-date';

jest.mock('expo-sqlite', () => jest.requireActual('../platform/db/expo-sqlite-mock'));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));
jest.mock('./haptics', () => ({ lightImpact: jest.fn() }));
const mockRouter = { canGoBack: jest.fn(), back: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const METRICS = { frame: { x: 0, y: 0, width: 360, height: 760 }, insets: { top: 24, left: 0, right: 0, bottom: 20 } };
let db: NodeDatabase;

beforeEach(() => {
  initI18n('vi');
  db = createTestDatabase();
  setClock(() => new Date(2026, 11, 6, 9, 0));
  // A cold start: the sticky date starts on the pinned today.
  useStickyDate.getState().resetToToday();
  seedFinance();
  const setup = completeSetup({ language: 'vi', currency: 'VND', cashOpeningBalance: 0, cashStartDate: '2026-12-01' });
  if (!setup.ok) throw new Error(setup.code);
});

afterEach(() => {
  setClock(null);
  db.$client.close();
  setDatabase(null);
  jest.clearAllMocks();
});

async function saveAnEntry() {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <EntryRoute />
    </SafeAreaProvider>,
  );
  await act(async () => {});
  await act(async () => fireEvent.press(screen.getByTestId('entry.numpad.5')));
  await act(async () => fireEvent.press(screen.getByTestId('entry.save')));
  expect(db.$client.prepare('SELECT count(*) AS n FROM entry').get()).toEqual({ n: 1 });
}

describe('entry route', () => {
  it('a save goes back to Home when there is history', async () => {
    mockRouter.canGoBack.mockReturnValue(true);
    await saveAnEntry();
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('opened by a deep link or cold start, a save replaces the sheet with Home', async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    await saveAnEntry();
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
