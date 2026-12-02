import { act, render, screen } from '@testing-library/react-native';
import { Appearance, Text } from 'react-native';

import {
  getThemePreference,
  resolveColorScheme,
  resolveThemePreference,
  setThemePreference,
  ThemeProvider,
  useOsTheme,
  useTheme,
} from './index';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: jest.fn() }));
const useColorScheme = jest.requireMock('react-native/Libraries/Utilities/useColorScheme').default as jest.Mock;

function Probe({ testID = 'probe' }: { testID?: string }) {
  const theme = useTheme();
  const os = useOsTheme();
  return <Text testID={testID}>{`${theme.scheme} ${theme.colors.surfaceBase} os:${os.scheme}`}</Text>;
}

const probe = () => screen.getByTestId('probe').props.children as string;

beforeEach(() => useColorScheme.mockReturnValue('light'));
afterEach(() => setThemePreference('system'));

describe('resolveThemePreference', () => {
  it.each([
    ['light', 'light'],
    ['dark', 'dark'],
    ['system', 'system'],
    [null, 'system'],
    [undefined, 'system'],
    ['sepia', 'system'],
    ['', 'system'],
  ])('maps stored %p to %p', (stored, expected) => {
    expect(resolveThemePreference(stored)).toBe(expected);
  });
});

describe('resolveColorScheme', () => {
  it.each([
    ['system', 'light', 'light'],
    ['system', 'dark', 'dark'],
    ['system', null, 'light'],
    ['system', 'unspecified', 'light'],
    ['dark', 'light', 'dark'],
    ['light', 'dark', 'light'],
  ] as const)('preference %s on OS %p draws %s', (preference, os, expected) => {
    expect(resolveColorScheme(preference, os)).toBe(expected);
  });
});

describe('setThemePreference', () => {
  it.each([
    ['dark', 'dark'],
    ['light', 'light'],
    ['system', 'auto'],
  ] as const)('applies %s to native UI as Appearance %s', (preference, native) => {
    const spy = jest.spyOn(Appearance, 'setColorScheme');
    setThemePreference(preference);
    expect(spy).toHaveBeenLastCalledWith(native);
    spy.mockRestore();
  });
});

describe('ThemeProvider', () => {
  it.each([
    ['light', 'light #FBF8F1'],
    ['dark', 'dark #1A1917'],
  ])('follows a %s OS scheme with no stored preference', async (os, expected) => {
    useColorScheme.mockReturnValue(os);
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(probe()).toBe(`${expected} os:${os}`);
  });

  it('lets a stored dark preference win on a light OS, and light on a dark OS', async () => {
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    await act(async () => setThemePreference('dark'));
    expect(getThemePreference()).toBe('dark');
    expect(probe()).toBe('dark #1A1917 os:light');

    useColorScheme.mockReturnValue('dark');
    await act(async () => setThemePreference('light'));
    expect(probe()).toBe('light #FBF8F1 os:dark');
  });

  it('follows the OS again for an unknown stored value', async () => {
    useColorScheme.mockReturnValue('dark');
    setThemePreference('light');
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    await act(async () => setThemePreference(resolveThemePreference('sepia')));
    expect(probe()).toBe('dark #1A1917 os:dark');
  });

  it('an explicit preference prop overrides the stored one', async () => {
    setThemePreference('dark');
    await render(
      <ThemeProvider preference="system">
        <Probe />
      </ThemeProvider>,
    );
    expect(probe()).toBe('light #FBF8F1 os:light');
  });

  it('useTheme outside a provider uses the OS scheme', async () => {
    setThemePreference('dark');
    await render(<Probe />);
    expect(probe()).toBe('light #FBF8F1 os:light');
  });
});
