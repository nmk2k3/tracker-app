// app/setup.tsx end to end on the real migrations (AD-18, UX-DR26): nothing persists
// before completion, Done writes everything at once, and the guard and currency update.
// Lives here, not in app/, so expo-router does not treat it as a route.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StatusBar, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// eslint-disable-next-line import/no-restricted-paths -- the test of the setup route itself
import Setup from '../../app/setup';
import { isSetupDone, refreshSetupStatus, resetSetupStatus } from '../core/app/app-settings';
import { setClock } from '../core/domain/calendar';
import { setDatabase } from '../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../platform/db/node';
import { appCurrencyCode, configureFormat, formatMoney } from '../platform/format';
import { initI18n } from '../platform/i18n';
import { seedFinance } from '../trackers/finance/app/ensure-seeded';

// First render loads the whole setup tree; under a full parallel run that can pass 5 s.
jest.setTimeout(30_000);

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));

let db: NodeDatabase;
const rows = (table: string) => db.$client.prepare(`SELECT * FROM ${table}`).all() as Record<string, unknown>[];
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
// The route under the root layout's provider, seeded with the window metrics as on a device.
const renderSetup = () =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <Setup />
    </SafeAreaProvider>,
  );
const press = (testID: string) => act(async () => fireEvent.press(screen.getByTestId(testID)));

beforeEach(() => {
  initI18n('vi');
  db = createTestDatabase();
  seedFinance();
  setClock(() => new Date(2026, 11, 3, 8, 0));
});

afterEach(() => {
  resetSetupStatus();
  setClock(null);
  configureFormat({ currency: 'VND' });
  db.$client.close();
  setDatabase(null);
});

it('Done writes the cash wallet and settings together, then flips the guard and the currency', async () => {
  await renderSetup();
  await press('setup.language.en');
  await press('setup.currency.USD');
  await press('setup.next');
  for (const key of ['2', '0', 'decimal', '5']) await press(`setup.numpad.${key}`);
  expect(rows('setting')).toEqual([]);
  expect(rows('fin_wallet')).toEqual([]);

  await press('setup.done');
  expect(rows('fin_wallet')).toEqual([
    expect.objectContaining({ key: 'cash', opening_balance: 2050, start_date: '2026-12-03' }),
  ]);
  const settings = Object.fromEntries(rows('setting').map((r) => [r.key, r.value])) as Record<string, string>;
  expect(Object.keys(settings).sort()).toEqual([
    'core.currency',
    'core.installedOn',
    'core.language',
    'core.setupDoneAt',
  ]);
  expect(settings['core.language']).toBe('en');
  expect(JSON.parse(settings['core.currency'])).toEqual({ code: 'USD', exponent: 2 });
  expect(settings['core.installedOn']).toBe('2026-12-03');
  expect(settings['core.setupDoneAt']).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  expect(isSetupDone()).toBe(true);
  expect(appCurrencyCode()).toBe('USD');
  expect(formatMoney(2050)).toBe('$20.50');
});

it('killed mid-setup: unmounting leaves no wallet, currency or settings', async () => {
  const view = await renderSetup();
  await press('setup.currency.USD');
  await press('setup.next');
  await press('setup.numpad.5');
  await act(async () => view.unmount());
  expect(rows('setting')).toEqual([]);
  expect(rows('fin_wallet')).toEqual([]);
  expect(refreshSetupStatus()).toBe(false);

  // The next start shows step 1 again, VND preselected, with dark status bar content on paper.
  await renderSetup();
  expect(screen.getByTestId('setup.step1')).toBeTruthy();
  const stack = (StatusBar as unknown as { _propsStack: { barStyle: { value: string } }[] })._propsStack;
  expect(stack[stack.length - 1].barStyle.value).toBe('dark-content');
  expect(screen.getByTestId('setup.currency.VND').props.accessibilityState).toMatchObject({ checked: true });
});

it('pads the page by the safe-area insets from the first render, not after a native layout pass', async () => {
  await renderSetup();
  expect(StyleSheet.flatten(screen.getByTestId('setup.page').props.style)).toMatchObject({
    paddingTop: 47,
    paddingBottom: 34,
    paddingLeft: 0,
    paddingRight: 0,
  });
});
