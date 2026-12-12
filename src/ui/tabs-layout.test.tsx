// UX-DR31 wiring of app/(tabs): the native tab bar with the Home tab, and Home on the
// dot-grid canvas with the add-button and the empty state (Story 1.5). Lives here, not in
// app/, so expo-router does not treat it as a route.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

// eslint-disable-next-line import/no-restricted-paths -- the test of the tab routes themselves
import TabsLayout from '../../app/(tabs)/_layout';
// eslint-disable-next-line import/no-restricted-paths -- the test of the tab routes themselves
import Home from '../../app/(tabs)/index';
import { checkDayChange, setClock } from '../core/domain/calendar';
import { setDatabase } from '../platform/db/database';
import { emitDatabaseChange } from '../platform/db/expo-sqlite-mock';
import { createTestDatabase, type NodeDatabase } from '../platform/db/node';
import { initI18n, setLanguage } from '../platform/i18n';
import { completeSetup } from '../trackers/finance/app/complete-setup';
import { seedFinance } from '../trackers/finance/app/ensure-seeded';
import { logEntry } from '../trackers/finance/app/log-entry';
import { dayParts, followed, swipeTarget } from '../trackers/finance/ui/day-switcher';
import { useStickyDate } from '../trackers/finance/ui/sticky-date';
import { ROUND_BUTTON_SIZE } from './buttons';
import { colors, ThemeProvider } from './theme';

// The day switcher changes days without its slide, so the tests need no animation frames.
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
    expect(screen.getByRole('header', { name: 'Trabit' })).toBeTruthy();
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
});

describe('Home day switcher (CAP-2)', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = createTestDatabase();
    setClock(() => new Date(2026, 11, 6, 9, 0));
    checkDayChange();
    setLanguage('vi');
    useStickyDate.getState().resetToToday();
    seedFinance();
    const setup = completeSetup({
      language: 'vi',
      currency: 'VND',
      cashOpeningBalance: 0,
      cashStartDate: '2026-12-01',
    });
    if (!setup.ok) throw new Error(setup.code);
  });

  afterEach(async () => {
    await act(async () => setLanguage('vi'));
    setClock(null);
    db.$client.close();
    setDatabase(null);
  });

  const renderHome = async () => {
    await render(<Home />);
    await act(async () => {});
  };
  const select = (date: string) => act(async () => useStickyDate.getState().select(date));

  const pill = () => StyleSheet.flatten(screen.getByTestId('home.day.pill').props.style);
  const resetShown = () =>
    StyleSheet.flatten(screen.getByTestId('home.day.resetSlot', { includeHiddenElements: true }).props.style)
      .opacity === 1;
  const disabled = (testID: string) => screen.getByTestId(testID).props.accessibilityState?.disabled === true;

  it('shows today in the header on the page, with no fill, with the reset hidden and the day after out of reach', async () => {
    await renderHome();
    expect(screen.getByTestId('home.day.primary')).toHaveTextContent('Hôm nay');
    expect(screen.getByTestId('home.day.secondary')).toHaveTextContent('6/12');
    expect(screen.getByTestId('home.day.open').props.accessibilityLabel).toBe('Đang ghi cho Hôm nay, Chủ nhật 6/12');
    expect(pill()).toMatchObject({ height: 40 });
    expect(pill().backgroundColor).toBeUndefined();
    expect(pill().borderWidth).toBeUndefined();
    expect(resetShown()).toBe(false);
    expect(screen.getByTestId('home.day.resetSlot', { includeHiddenElements: true }).props.pointerEvents).toBe('none');
    expect(disabled('home.day.next')).toBe(true);
    expect(disabled('home.day.prev')).toBe(false);
  });

  it('the arrows step a day at a time and write the sticky date; away from today it offers the reset', async () => {
    await renderHome();
    await act(async () => fireEvent.press(screen.getByTestId('home.day.prev')));
    expect(useStickyDate.getState().date).toBe('2026-12-05');
    expect(screen.getByTestId('home.day.primary')).toHaveTextContent('Hôm qua');
    expect(pill().backgroundColor).toBeUndefined();
    expect(resetShown()).toBe(true);
    await act(async () => fireEvent.press(screen.getByTestId('home.day.prev')));
    await act(async () => fireEvent.press(screen.getByTestId('home.day.prev')));
    // Past the three relative days: the weekday, then the date.
    expect(screen.getByTestId('home.day.primary')).toHaveTextContent('Thứ Năm');
    expect(screen.getByTestId('home.day.secondary')).toHaveTextContent('3/12');
    await act(async () => fireEvent.press(screen.getByTestId('home.day.next')));
    expect(useStickyDate.getState().date).toBe('2026-12-04');
    await act(async () => setLanguage('en'));
    expect(screen.getByTestId('home.day.primary')).toHaveTextContent('2 days ago');
  });

  it('the switcher is as wide as the longest day label plus the two arrows, capped for large text', async () => {
    await renderHome();
    const measure = screen.getByTestId('home.day.measure', { includeHiddenElements: true });
    await act(async () => fireEvent(measure, 'layout', { nativeEvent: { layout: { width: 99.4, height: 20 } } }));
    expect(pill()).toMatchObject({ width: 100 + 8 + 2 * 48 });
    await act(async () => fireEvent(measure, 'layout', { nativeEvent: { layout: { width: 400, height: 20 } } }));
    expect(pill()).toMatchObject({ width: 168 + 2 * 48 });
  });

  it('the strip holds the day before beside today, and no day after it; a past day has both', async () => {
    await renderHome();
    const shown = () =>
      screen
        .getAllByText(/./, { includeHiddenElements: true })
        .map((node) => node.props.children)
        .flat()
        .join(' ');
    expect(shown()).toContain('Hôm qua 5/12');
    expect(shown()).not.toContain('7/12');
    await select('2026-12-04');
    expect(shown()).toContain('3/12');
    expect(shown()).toContain('Hôm qua 5/12');
  });

  it('the reset button puts the sticky date back on today', async () => {
    await renderHome();
    await select('2026-11-28');
    await act(async () => fireEvent.press(screen.getByTestId('home.day.today')));
    expect(useStickyDate.getState().date).toBe('2026-12-06');
    expect(resetShown()).toBe(false);
  });

  it('tapping the day opens the month picker sheet', async () => {
    await renderHome();
    await act(async () => fireEvent(screen.getByTestId('home.day.open'), 'accessibilityTap'));
    expect(mockPush).toHaveBeenCalledWith('/day-picker');
  });

  it('a day in another year shows its year', async () => {
    await renderHome();
    await select('2025-12-31');
    expect(screen.getByTestId('home.day.primary')).toHaveTextContent('Thứ Tư');
    expect(screen.getByTestId('home.day.secondary')).toHaveTextContent('31/12/2025');
  });

  it('goes back to today at midnight, when the day change resets the sticky date', async () => {
    await renderHome();
    await select('2026-12-05');
    expect(resetShown()).toBe(true);
    setClock(() => new Date(2026, 11, 7, 0, 0, 1));
    await act(async () => {
      checkDayChange();
    });
    expect(useStickyDate.getState().date).toBe('2026-12-07');
    expect(screen.getByTestId('home.day.primary')).toHaveTextContent('Hôm nay');
    expect(resetShown()).toBe(false);
  });
});

describe('swipeTarget', () => {
  it('a drag right goes a day back, a drag left a day forward, never past today', () => {
    expect(swipeTarget('2026-12-06', '2026-12-06', 60, 0)).toBe('2026-12-05');
    expect(swipeTarget('2026-12-01', '2026-12-06', -60, 0)).toBe('2026-12-02');
    expect(swipeTarget('2026-12-06', '2026-12-06', -60, 0)).toBeNull();
  });

  it('a short slow drag does nothing; a fast flick counts', () => {
    expect(swipeTarget('2026-12-04', '2026-12-06', 20, 0.1)).toBeNull();
    expect(swipeTarget('2026-12-04', '2026-12-06', 20, 0.8)).toBe('2026-12-03');
    expect(swipeTarget('2026-12-04', '2026-12-06', 0, 0)).toBeNull();
  });

  it('crosses a month and a year', () => {
    expect(swipeTarget('2026-01-01', '2026-12-06', 60, 0)).toBe('2025-12-31');
  });
});

describe('followed', () => {
  it('tracks the finger, with only a 0.15× rubber band towards the future at today', () => {
    expect(followed(40, false)).toBe(40);
    expect(followed(-40, false)).toBe(-40);
    expect(followed(40, true)).toBe(40);
    expect(followed(-40, true)).toBe(-6);
  });
});

describe('dayParts', () => {
  it('names the last three days, then the weekday with the date, adding the year when it differs', () => {
    expect(dayParts('2026-12-06', '2026-12-06')).toEqual({
      primary: { key: 'finance.entry.date.today' },
      secondary: 'short',
    });
    expect(dayParts('2026-12-04', '2026-12-06').primary).toEqual({ key: 'finance.entry.date.dayBefore' });
    expect(dayParts('2026-12-03', '2026-12-06')).toEqual({ primary: { weekday: 4 }, secondary: 'short' });
    expect(dayParts('2025-12-31', '2026-01-01')).toEqual({
      primary: { key: 'finance.entry.date.yesterday' },
      secondary: 'short',
    });
    expect(dayParts('2025-12-29', '2026-01-01')).toEqual({ primary: { weekday: 1 }, secondary: 'shortYear' });
  });
});
