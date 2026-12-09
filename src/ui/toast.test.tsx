// DESIGN.md toast (UX-DR33): ink fill with paper text, above the tab bar, announced, gone
// after 2 s; a new toast replaces the current one.
import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors, ThemeProvider } from './theme';
import { resetToasts, showToast, TAB_BAR_HEIGHT, TOAST_DURATION_MS, TOAST_FADE_MS, ToastHost } from './toast';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => 'light' }));

const METRICS = { frame: { x: 0, y: 0, width: 360, height: 760 }, insets: { top: 24, left: 0, right: 0, bottom: 20 } };
const renderHost = (preference: 'light' | 'dark' = 'light') =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider preference={preference}>
        <ToastHost />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
const flat = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);

beforeEach(() => {
  resetToasts();
  jest.useFakeTimers();
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(true);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('toast', () => {
  it('shows nothing until asked', async () => {
    await renderHost();
    expect(screen.queryByTestId('toast')).toBeNull();
  });

  it('shows the message in ink on paper above the tab bar, announces it and hides after 2 s', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await renderHost();
    await act(async () => showToast('Đã lưu'));
    expect(screen.getByTestId('toast.message')).toHaveTextContent('Đã lưu');
    expect(announce).toHaveBeenCalledWith('Đã lưu');
    expect(flat('toast.body')).toMatchObject({ backgroundColor: colors.light.inkPrimary, borderRadius: 12 });
    expect(StyleSheet.flatten(screen.getByTestId('toast.message').props.style).color).toBe(colors.light.surfaceBase);
    expect(flat('toast')).toMatchObject({ position: 'absolute', bottom: 20 + TAB_BAR_HEIGHT + 16 });
    expect(screen.getByTestId('toast').props.pointerEvents).toBe('none');

    await act(async () => jest.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(screen.getByTestId('toast')).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(1));
    expect(screen.queryByTestId('toast')).toBeNull();
    expect(TOAST_DURATION_MS).toBe(2000);
  });

  it('keeps the ink-on-paper pairing in dark mode', async () => {
    await renderHost('dark');
    await act(async () => showToast('Saved'));
    expect(flat('toast.body').backgroundColor).toBe(colors.dark.inkPrimary);
    expect(StyleSheet.flatten(screen.getByTestId('toast.message').props.style).color).toBe(colors.dark.surfaceBase);
  });

  it('a new toast replaces the current one and gets its own 2 s', async () => {
    await renderHost();
    await act(async () => showToast('one'));
    await act(async () => jest.advanceTimersByTime(1500));
    await act(async () => showToast('two'));
    expect(screen.getByTestId('toast.message')).toHaveTextContent('two');
    await act(async () => jest.advanceTimersByTime(1500));
    expect(screen.getByTestId('toast.message')).toHaveTextContent('two');
    await act(async () => jest.advanceTimersByTime(500));
    expect(screen.queryByTestId('toast')).toBeNull();
  });

  it('fades in unless Reduce Motion is on', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(false);
    await renderHost();
    await act(async () => {});
    await act(async () => showToast('Đã lưu'));
    expect(flat('toast.body').opacity).toBe(0);
    expect(timing).toHaveBeenCalledWith(expect.anything(), { toValue: 1, duration: 150, useNativeDriver: true });
  });

  it('fades out the way it faded in, then unmounts', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(false);
    await renderHost();
    await act(async () => {});
    await act(async () => showToast('Đã lưu'));
    await act(async () => jest.advanceTimersByTime(TOAST_DURATION_MS));
    expect(timing).toHaveBeenLastCalledWith(expect.anything(), {
      toValue: 0,
      duration: TOAST_FADE_MS,
      useNativeDriver: true,
    });
    expect(screen.getByTestId('toast.message')).toHaveTextContent('Đã lưu');
    await act(async () => jest.advanceTimersByTime(TOAST_FADE_MS + 50));
    expect(screen.queryByTestId('toast')).toBeNull();
  });

  it('under Reduce Motion it appears at once, without animating', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    await renderHost();
    await act(async () => {});
    await act(async () => showToast('Đã lưu'));
    expect(flat('toast.body').opacity).toBe(1);
    expect(timing).not.toHaveBeenCalled();
  });
});
