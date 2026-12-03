// UX-DR31 wiring of app/(tabs): the native tab bar with the Home tab, and Home on the
// dot-grid canvas. Lives here, not in app/, so expo-router does not treat it as a route.
import { act, render, screen } from '@testing-library/react-native';

// eslint-disable-next-line import/no-restricted-paths -- the test of the tab routes themselves
import TabsLayout from '../../app/(tabs)/_layout';
// eslint-disable-next-line import/no-restricted-paths -- the test of the tab routes themselves
import Home from '../../app/(tabs)/index';
import { initI18n, setLanguage } from '../platform/i18n';
import { ThemeProvider } from './theme';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));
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
  it('draws on the dot-grid canvas', async () => {
    await render(<Home />);
    expect(screen.getByTestId('dot-grid', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Trabit' })).toBeTruthy();
  });

  it.each([
    ['vi', 'Ghi khoản đầu tiên'],
    ['en', 'Log your first entry'],
  ] as const)('shows the empty state in %s', async (language, text) => {
    await render(<Home />);
    await act(async () => setLanguage(language));
    expect(screen.getByTestId('home.empty').props.children).toBe(text);
  });
});
