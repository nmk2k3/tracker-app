// app/day-picker.tsx (CAP-2, AD-6, AD-7): the Home day switcher's month picker sheet. A pick
// writes the sticky date and closes the sheet, going back when there is history and
// replacing it with Home when opened by a deep link. Any past day can be picked, before
// the wallet's start date too; the future cannot.
// Lives here, not in app/, so expo-router does not treat it as a route.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// eslint-disable-next-line import/no-restricted-paths -- the test of the day-picker route itself
import DayPickerRoute from '../../app/day-picker';
import { setClock } from '../core/domain/calendar';
import { initI18n } from '../platform/i18n';
import { useStickyDate } from '../trackers/finance/ui/sticky-date';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));
const mockRouter = { canGoBack: jest.fn(), back: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const METRICS = { frame: { x: 0, y: 0, width: 360, height: 760 }, insets: { top: 24, left: 0, right: 0, bottom: 20 } };

beforeEach(() => {
  initI18n('vi');
  setClock(() => new Date(2026, 11, 6, 9, 0));
  useStickyDate.getState().select('2026-12-04');
});

afterEach(() => {
  setClock(null);
  jest.clearAllMocks();
});

const renderRoute = async () => {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <DayPickerRoute />
    </SafeAreaProvider>,
  );
  await act(async () => {});
};
const disabled = (testID: string) => screen.getByTestId(testID).props.accessibilityState?.disabled === true;

describe('day-picker route', () => {
  it('opens on the sticky date with its question; the future is out of reach', async () => {
    await renderRoute();
    expect(screen.getByText('Ghi cho ngày nào?')).toBeTruthy();
    expect(screen.getByTestId('entry.datePicker.month')).toHaveTextContent('Tháng 12, 2026');
    expect(disabled('entry.datePicker.day.2026-12-07')).toBe(true);
    expect(disabled('entry.datePicker.next')).toBe(true);
    expect(disabled('entry.datePicker.prev')).toBe(false);
  });

  it('a pick writes the sticky date and goes back to Home', async () => {
    mockRouter.canGoBack.mockReturnValue(true);
    await renderRoute();
    await act(async () => fireEvent.press(screen.getByTestId('entry.datePicker.prev')));
    await act(async () => fireEvent.press(screen.getByTestId('entry.datePicker.day.2026-11-20')));
    expect(useStickyDate.getState().date).toBe('2026-11-20');
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('opened with nothing to go back to, a pick replaces it with Home', async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    await renderRoute();
    await act(async () => fireEvent.press(screen.getByTestId('entry.datePicker.day.2026-12-06')));
    expect(useStickyDate.getState().date).toBe('2026-12-06');
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });
});
