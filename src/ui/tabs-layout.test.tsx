// UX-DR31 wiring of app/(tabs): the native tab bar with the Home tab, and Home on the
// dot-grid canvas with the add-button and the empty state (Story 1.5); the headline
// figures and the recent feed, live after a save, on a page that scrolls header included
// (Story 1.7), with no day switcher: Home is the glance across days. Lives here, not in app/, so expo-router does not
// treat it as a route.
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

// eslint-disable-next-line import/no-restricted-paths -- the test of the tab routes themselves
import TabsLayout from '../../app/(tabs)/_layout';
// eslint-disable-next-line import/no-restricted-paths -- the test of the tab routes themselves
import Home from '../../app/(tabs)/index';
import { checkDayChange, setClock } from '../core/domain/calendar';
import { setDatabase } from '../platform/db/database';
import { emitDatabaseChange } from '../platform/db/expo-sqlite-mock';
import { createTestDatabase, type NodeDatabase } from '../platform/db/node';
import { MINUS, NBSP } from '../platform/format';
import { initI18n, setLanguage } from '../platform/i18n';
import { completeSetup } from '../trackers/finance/app/complete-setup';
import { seedFinance } from '../trackers/finance/app/ensure-seeded';
import { logEntry } from '../trackers/finance/app/log-entry';
import { useStickyDate } from '../trackers/finance/ui/sticky-date';
import { ROUND_BUTTON_SIZE } from './buttons';
import { colors, ThemeProvider } from './theme';

jest.mock('./use-reduce-motion', () => ({ useReduceMotion: () => true }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));
jest.mock('expo-sqlite', () => jest.requireActual('../platform/db/expo-sqlite-mock'));
const mockPush = jest.fn();
// useFocusEffect runs on mount, as when Home is first focused; `mockRefocus` replays it,
// as when the entry sheet closes and Home is focused again.
let mockRefocus: () => void = () => {};
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    useRouter: () => ({ push: mockPush }),
    useFocusEffect: (effect: () => void) => {
      useEffect(() => {
        mockRefocus = effect;
        effect();
      }, [effect]);
    },
  };
});
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => 'light' }));
jest.mock('expo-router/native-tabs', () => {
  const { Text, View } = jest.requireActual('react-native');
  const NativeTabs = ({ children, ...props }: { children: unknown }) => (
    <View testID="native-tabs" {...props}>
      {children}
    </View>
  );
  const Trigger = ({ children, name, testID }: { children: unknown; name: string; testID: string }) => (
    <View testID={testID} accessibilityHint={name}>
      {children}
    </View>
  );
  Trigger.Icon = function Icon(props: object) {
    return <View testID="tab-icon" {...props} />;
  };
  Trigger.Label = function Label({ children }: { children: string }) {
    return <Text testID="tab-label">{children}</Text>;
  };
  NativeTabs.Trigger = Trigger;
  return { NativeTabs };
});

beforeAll(() => initI18n('vi'));

describe('tabs layout', () => {
  it.each([
    ['vi', 'Trang chủ'],
    ['en', 'Home'],
  ] as const)('labels the Home tab in %s', async (language, label) => {
    await render(<TabsLayout />);
    await act(async () => setLanguage(language));
    expect(screen.getByTestId('tab-label').props.children).toBe(label);
  });

  it('shows the Home tab with the generated icons and tab-bar tokens', async () => {
    await render(
      <ThemeProvider preference="dark">
        <TabsLayout />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('tab.home').props.accessibilityHint).toBe('index');
    const icon = screen.getByTestId('tab-icon').props;
    expect(icon.drawable).toBe('tab_home');
    expect(icon.renderingMode).toBe('template');
    expect(icon.src).toBeTruthy();
    const tabs = screen.getByTestId('native-tabs').props;
    expect(tabs.backgroundColor).toBe('#1A1917');
    expect(tabs.iconColor).toEqual({ default: '#A59E92', selected: '#EFEAE0' });
    expect(tabs.labelStyle.selected).toMatchObject({ fontFamily: 'Inter', color: '#EFEAE0' });
  });
});

describe('Home', () => {
  let db: NodeDatabase;
  let cashId: string;

  beforeEach(() => {
    db = createTestDatabase();
    setClock(() => new Date(2026, 11, 6, 9, 0));
    // A cold start on Dec 6: the calendar has seen today and the sticky date is on it.
    checkDayChange();
    useStickyDate.getState().resetToToday();
    setLanguage('vi');
    seedFinance();
    const setup = completeSetup({
      language: 'vi',
      currency: 'VND',
      cashOpeningBalance: 0,
      cashStartDate: '2026-12-01',
    });
    if (!setup.ok) throw new Error(setup.code);
    cashId = setup.value.id;
  });

  afterEach(() => {
    setClock(null);
    db.$client.close();
    setDatabase(null);
    mockPush.mockClear();
  });

  const renderHome = async () => {
    await render(<Home />);
    await act(async () => {});
  };

  it('draws on the dot-grid canvas', async () => {
    await renderHome();
    expect(screen.getByTestId('dot-grid', { includeHiddenElements: true })).toBeTruthy();
    // The page is headed by the month, large, with the year beside it.
    expect(screen.getByRole('header', { name: 'Tháng 12, 2026' })).toBeTruthy();
    expect(screen.getByTestId('home.month')).toHaveTextContent('Tháng 12');
    expect(screen.getByTestId('home.year')).toHaveTextContent('2026');
  });

  it.each([
    ['vi', 'Trang này còn trống.', 'Ghi khoản đầu tiên', 'Ghi khoản mới'],
    ['en', 'This page is still blank.', 'Log your first entry', 'New entry'],
  ] as const)('shows the empty state and its action in %s', async (language, line, action, add) => {
    await renderHome();
    await act(async () => setLanguage(language));
    expect(screen.getByTestId('home.empty.line').props.children).toBe(line);
    expect(screen.getByTestId('home.empty.action')).toHaveTextContent(action);
    expect(screen.getByTestId('home.add').props.accessibilityLabel).toBe(add);
  });

  it('the add-button and the empty-state action both open the entry sheet', async () => {
    await renderHome();
    await act(async () => fireEvent.press(screen.getByTestId('home.add')));
    await act(async () => mockRefocus());
    await act(async () => fireEvent.press(screen.getByTestId('home.empty.action')));
    expect(mockPush.mock.calls).toEqual([['/entry'], ['/entry']]);
  });

  it('a double tap opens one sheet; Home opens another only once it is focused again', async () => {
    await renderHome();
    await act(async () => {
      fireEvent.press(screen.getByTestId('home.add'));
      fireEvent.press(screen.getByTestId('home.add'));
    });
    await act(async () => fireEvent.press(screen.getByTestId('home.empty.action')));
    expect(mockPush).toHaveBeenCalledTimes(1);
    await act(async () => mockRefocus());
    await act(async () => fireEvent.press(screen.getByTestId('home.add')));
    expect(mockPush).toHaveBeenCalledTimes(2);
  });

  it('the add-button is a 56px accent circle at the bottom right, with a plus', async () => {
    await renderHome();
    expect(StyleSheet.flatten(screen.getByTestId('home.add').props.style)).toMatchObject({
      width: ROUND_BUTTON_SIZE,
      height: 56,
      borderRadius: 9999,
      backgroundColor: colors.light.accent,
    });
    expect(StyleSheet.flatten(screen.getByTestId('home.addSlot').props.style)).toMatchObject({
      position: 'absolute',
      right: 16,
      bottom: 16,
    });
  });

  it('hides the empty state once an entry exists; the add-button stays', async () => {
    await renderHome();
    expect(screen.getByTestId('home.empty')).toBeTruthy();
    expect(logEntry({ amount: 25000, walletId: cashId }).ok).toBe(true);
    await act(async () => emitDatabaseChange('entry'));
    expect(screen.queryByTestId('home.empty')).toBeNull();
    expect(screen.getByTestId('home.add')).toBeTruthy();
  });

  it('with entries already logged, the empty state never shows', async () => {
    expect(logEntry({ amount: 25000, walletId: cashId }).ok).toBe(true);
    const seen: boolean[] = [];
    await render(<Home />);
    seen.push(screen.queryByTestId('home.empty') !== null);
    await act(async () => {});
    seen.push(screen.queryByTestId('home.empty') !== null);
    expect(seen).toEqual([false, false]);
  });

  // The figure's text, its smaller currency symbol included.
  const deep = (node: unknown): string =>
    typeof node === 'string' || typeof node === 'number'
      ? String(node)
      : Array.isArray(node)
        ? node.map(deep).join('')
        : node && typeof node === 'object' && 'props' in node
          ? deep((node as { props: { children?: unknown } }).props.children)
          : '';
  const amount = (testID: string) => deep(screen.getByTestId(testID).props.children);

  it('shows the figures under the header from the first frame, at 0 before any entry, with the empty state', async () => {
    await renderHome();
    expect(amount('home.figure.left.amount')).toBe(`0${NBSP}₫`);
    expect(amount('home.figure.spent.amount')).toBe(`0${NBSP}₫`);
    expect(screen.getByTestId('home.empty')).toBeTruthy();
    expect(screen.queryByTestId('home.feed')).toBeNull();
  });

  it("a save updates the figures and today's group without a restart", async () => {
    expect(logEntry({ amount: 40_000, walletId: cashId, occurredOn: '2026-12-02' }).ok).toBe(true);
    await renderHome();
    expect(amount('home.figure.spent.amount')).toBe(`40.000${NBSP}₫`);
    expect(screen.queryByTestId('home.feed.day.2026-12-06')).toBeNull();

    const saved = logEntry({ amount: 25_000, walletId: cashId });
    if (!saved.ok) throw new Error(saved.code);
    await act(async () => emitDatabaseChange('entry', 'fin_entry', 'setting'));
    expect(amount('home.figure.left.amount')).toBe(`${MINUS}65.000${NBSP}₫`);
    expect(amount('home.figure.spent.amount')).toBe(`65.000${NBSP}₫`);
    expect(screen.getByTestId('home.feed.day.2026-12-06').props.accessibilityLabel).toBe(
      'Hôm nay, 6/12, đã chi 25.000 đồng',
    );
    expect(screen.getByTestId(`home.feed.row.${saved.value.id}`)).toBeTruthy();
    expect(screen.getByTestId('home.feed.day.2026-12-02')).toBeTruthy();
  });

  it('Home has no day switcher; the week strip marks this week and a tap on a day starts logging on it', async () => {
    expect(logEntry({ amount: 40_000, walletId: cashId, occurredOn: '2026-12-02' }).ok).toBe(true);
    await renderHome();
    expect(screen.queryByTestId('home.day')).toBeNull();
    // Sunday 6 Dec: the week runs Mon 30 Nov to Sun 6 Dec.
    expect(screen.getByTestId('home.week.2026-11-30')).toBeTruthy();
    // A logged day sits on an accent-tinted disc over an accent bullet; an empty past day in a
    // dashed amber ring over the amber open dot.
    const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);
    expect(style('home.week.2026-12-02.number').backgroundColor).toBe(colors.light.accentFill);
    expect(style('home.week.2026-12-02.done').backgroundColor).toBe(colors.light.accent);
    expect(style('home.week.2026-12-03.number')).toMatchObject({
      borderStyle: 'dashed',
      borderColor: colors.light.emptyDay,
    });
    expect(style('home.week.2026-12-03.open').backgroundColor).toBe(colors.light.emptyDay);
    // Today is the strip's one solid accent pill and, still open, has no mark.
    expect(style('home.week.2026-12-06.pill').backgroundColor).toBe(colors.light.accent);
    expect(style('home.week.2026-12-02.pill').backgroundColor).toBeUndefined();
    expect(screen.queryByTestId('home.week.2026-12-06.open')).toBeNull();
    expect(screen.getByTestId('home.week.2026-12-03').props.accessibilityLabel).toBe('Thứ Năm 3/12, chưa ghi');
    expect(screen.getByTestId('home.week.2026-12-06').props.accessibilityLabel).toBe('Hôm nay, Chủ nhật 6/12');
    // The strip shows this week's open days, so the feed repeats none of them.
    expect(screen.queryByTestId('home.feed.gap.2026-12-03')).toBeNull();
    await act(async () => fireEvent.press(screen.getByTestId('home.week.2026-12-03')));
    expect(useStickyDate.getState().date).toBe('2026-12-03');
    expect(mockPush).toHaveBeenCalledWith('/entry');
  });

  it('a run of unlogged days before this week shows in the feed and starts a backfill on its first day', async () => {
    expect(logEntry({ amount: 40_000, walletId: cashId, occurredOn: '2026-12-01' }).ok).toBe(true);
    setClock(() => new Date(2026, 11, 9, 9, 0));
    checkDayChange();
    expect(logEntry({ amount: 10_000, walletId: cashId, occurredOn: '2026-12-08' }).ok).toBe(true);
    await renderHome();
    // Wednesday 9 Dec: the strip starts Monday 7; 2–6 Dec is the feed's to show.
    expect(screen.getByTestId('home.feed.gap.2026-12-02')).toBeTruthy();
    expect(screen.queryByTestId('home.feed.gap.2026-12-07')).toBeNull();
    // The days after today cannot be logged yet, and carry no mark.
    expect(screen.getByTestId('home.week.2026-12-10').props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.queryByTestId('home.week.2026-12-10.open')).toBeNull();
    expect(screen.getByTestId('home.week.2026-12-10').props.accessibilityLabel).toBe('Thứ Năm 10/12, chưa tới');
    await act(async () => fireEvent.press(screen.getByTestId('home.feed.gap.2026-12-02')));
    expect(useStickyDate.getState().date).toBe('2026-12-02');
    expect(mockPush).toHaveBeenCalledWith('/entry');
  });

  it('the whole page scrolls, header included, while the add button stays outside it', async () => {
    expect(logEntry({ amount: 25_000, walletId: cashId }).ok).toBe(true);
    await renderHome();
    const scroll = screen.getByTestId('home.scroll');
    // The dotted paper is inside the scroll, so its dots move with the rows.
    for (const testID of ['home.paper', 'home.header', 'home.figures', 'home.feed']) {
      expect(within(scroll).getByTestId(testID)).toBeTruthy();
    }
    expect(within(scroll).queryByTestId('home.add')).toBeNull();
    // The last row clears the 56px add button and its 16px margin.
    expect(StyleSheet.flatten(screen.getByTestId('home.paper').props.style).paddingBottom).toBeGreaterThanOrEqual(
      56 + 16,
    );
  });
});
