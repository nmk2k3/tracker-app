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
import { useStickyDate } from '../trackers/finance/ui/sticky-date';
import { ROUND_BUTTON_SIZE } from './buttons';
import { colors, ThemeProvider } from './theme';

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

describe('Home date-banner (CAP-2)', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = createTestDatabase();
    setClock(() => new Date(2026, 11, 6, 9, 0));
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

  it('is hidden while the sticky date is today', async () => {
    await renderHome();
    expect(screen.queryByTestId('home.dateBanner')).toBeNull();
  });

  it('shows the day new entries go to under the title, with "Về hôm nay"', async () => {
    await renderHome();
    await select('2026-12-05');
    expect(screen.getByTestId('home.dateBanner.text')).toHaveTextContent('Đang ghi cho Thứ Bảy 5/12');
    expect(screen.getByTestId('home.dateBanner.reset')).toHaveTextContent('Về hôm nay');
    expect(screen.getByTestId('home.dateBanner.reset').props.accessibilityRole).toBe('button');
    expect(StyleSheet.flatten(screen.getByTestId('home.dateBanner.reset').props.style)).toMatchObject({
      minHeight: 48,
    });
    expect(StyleSheet.flatten(screen.getByTestId('home.dateBanner').props.style)).toMatchObject({
      backgroundColor: colors.light.emptyDayFill,
      marginHorizontal: -16,
    });
    await act(async () => setLanguage('en'));
    expect(screen.getByTestId('home.dateBanner.text')).toHaveTextContent('Logging for Sat, Dec 5');
    expect(screen.getByTestId('home.dateBanner.reset')).toHaveTextContent('Back to today');
  });

  it('puts "Về hôm nay" under the text, without the "·", when one line does not fit', async () => {
    await renderHome();
    await select('2026-12-05');
    expect(screen.getByTestId('home.dateBanner.row')).toBeTruthy();
    expect(screen.getByTestId('home.dateBanner.separator')).toBeTruthy();
    const layout = (testID: string, width: number) =>
      fireEvent(screen.getByTestId(testID), 'layout', { nativeEvent: { layout: { width, height: 20 } } });
    await act(async () => {
      for (const index of [0, 1, 2]) {
        fireEvent(screen.getByTestId(`home.dateBanner.measure.${index}`, { includeHiddenElements: true }), 'layout', {
          nativeEvent: { layout: { width: 150, height: 20 } },
        });
      }
    });
    // Three labels of 150 and 24 of padding: 474 fits 500, not 360.
    await act(async () => layout('home.dateBanner.row', 500));
    expect(screen.getByTestId('home.dateBanner.row')).toBeTruthy();
    await act(async () => layout('home.dateBanner.row', 360));
    expect(screen.getByTestId('home.dateBanner.stack')).toBeTruthy();
    expect(screen.queryByTestId('home.dateBanner.separator')).toBeNull();
    expect(screen.getByTestId('home.dateBanner.reset')).toBeTruthy();
  });

  it('"Về hôm nay" hides it and puts the sticky date back on today', async () => {
    await renderHome();
    await select('2026-11-28');
    await act(async () => fireEvent.press(screen.getByTestId('home.dateBanner.reset')));
    expect(screen.queryByTestId('home.dateBanner')).toBeNull();
    expect(useStickyDate.getState().date).toBe('2026-12-06');
  });

  it('hides at midnight, when the day change resets the sticky date', async () => {
    await renderHome();
    await select('2026-12-05');
    expect(screen.getByTestId('home.dateBanner')).toBeTruthy();
    setClock(() => new Date(2026, 11, 7, 0, 0, 1));
    await act(async () => {
      checkDayChange();
    });
    expect(useStickyDate.getState().date).toBe('2026-12-07');
    expect(screen.queryByTestId('home.dateBanner')).toBeNull();
  });
});
