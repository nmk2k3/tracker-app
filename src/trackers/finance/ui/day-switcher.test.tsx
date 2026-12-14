// The day switcher (Story 1.6; DESIGN.md day-switcher) and its "↺" reset, on their own:
// Home no longer carries them (2026-12-13), so they wait for a one-day view. The arrows,
// the swipe that yields a vertical drag to a scrolling page, the tap that opens the month
// picker, the reset, and the midnight reset of the sticky date.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Animated, StyleSheet, View } from 'react-native';

// eslint-disable-next-line import/no-restricted-paths -- test-only: pins today and fires the day change
import { checkDayChange, setClock } from '../../../core/domain/calendar';
import { initI18n, setLanguage } from '../../../platform/i18n';
import { BackToToday, claimsSwipe, dayParts, DaySwitcher, followed, swipeTarget } from './day-switcher';
import { useStickyDate } from './sticky-date';

// The switcher changes days without its slide, so the tests need no animation frames;
// a test that needs the slide turns `mockReduceMotion` off.
let mockReduceMotion = true;
jest.mock('../../../ui/use-reduce-motion', () => ({ useReduceMotion: () => mockReduceMotion }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => 'light' }));
const mockPush = jest.fn();

beforeAll(() => initI18n('vi'));

describe('day switcher (CAP-2)', () => {
  beforeEach(() => {
    setClock(() => new Date(2026, 11, 6, 9, 0));
    checkDayChange();
    setLanguage('vi');
    useStickyDate.getState().resetToToday();
  });

  afterEach(async () => {
    await act(async () => setLanguage('vi'));
    setClock(null);
    mockPush.mockClear();
  });

  // The switcher and its reset as a one-day view's header would hold them.
  const renderHome = async () => {
    await render(
      <View>
        <DaySwitcher onOpenCalendar={() => mockPush('/day-picker')} />
        <BackToToday />
      </View>,
    );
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

  it('a tap on the day goes through a press and opens the month picker', async () => {
    await renderHome();
    await act(async () => fireEvent.press(screen.getByTestId('home.day.open')));
    expect(mockPush).toHaveBeenCalledWith('/day-picker');
  });

  // A one-finger touch that went from (100, 100) by (dx, dy), as the responder system reports it.
  let stamp = 0;
  const touch = (fromX: number, fromY: number, toX: number, toY: number) => {
    stamp += 1;
    return {
      nativeEvent: { touches: [{}], changedTouches: [{}], timestamp: stamp },
      touchHistory: {
        mostRecentTimeStamp: stamp,
        numberActiveTouches: 1,
        indexOfSingleActiveTouch: 0,
        touchBank: [
          {
            touchActive: true,
            startPageX: 100,
            startPageY: 100,
            startTimeStamp: 0,
            previousPageX: fromX,
            previousPageY: fromY,
            previousTimeStamp: stamp - 1,
            currentPageX: toX,
            currentPageY: toY,
            currentTimeStamp: stamp,
          },
        ],
      },
    };
  };
  const swiper = () => screen.getByTestId('home.day.swipe').props;
  /** Starts a touch and moves it; returns whether the swiper claimed it. */
  const drag = (dx: number, dy: number) => {
    const start = touch(100, 100, 100, 100);
    swiper().onStartShouldSetResponderCapture(start);
    const claimedAtStart = swiper().onStartShouldSetResponder(start);
    // The responder system offers each move to the capture handler, then to the bubbling one.
    const move = touch(100, 100, 100 + dx, 100 + dy);
    swiper().onMoveShouldSetResponderCapture(move);
    return { claimedAtStart, claimedOnMove: swiper().onMoveShouldSetResponder(move) };
  };

  it('a vertical drag that starts on the day is left to the page: the swiper never claims it', async () => {
    await renderHome();
    expect(drag(3, 40)).toEqual({ claimedAtStart: false, claimedOnMove: false });
    expect(drag(-20, -40)).toEqual({ claimedAtStart: false, claimedOnMove: false });
    // A wobble inside the tap slop stays a tap.
    expect(drag(6, 2)).toEqual({ claimedAtStart: false, claimedOnMove: false });
    expect(useStickyDate.getState().date).toBe('2026-12-06');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('a sideways drag claims the touch and still steps the day', async () => {
    await renderHome();
    expect(drag(30, 4)).toEqual({ claimedAtStart: false, claimedOnMove: true });
    await act(async () => {
      swiper().onResponderGrant(touch(100, 100, 130, 104));
      swiper().onResponderMove(touch(100, 100, 160, 104));
      swiper().onResponderRelease(touch(160, 104, 160, 104));
    });
    expect(useStickyDate.getState().date).toBe('2026-12-05');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('a tap on the day during a slide does not open the month picker', async () => {
    mockReduceMotion = false;
    let timing: jest.SpyInstance | undefined;
    try {
      await renderHome();
      // Called directly: the swiper never claims a touch at start, so fireEvent treats it as disabled.
      await act(async () =>
        screen
          .getByTestId('home.day.swipe')
          .props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 120, height: 40 } } }),
      );
      // The slide starts and never lands: Jest's Animated would finish it at once.
      timing = jest.spyOn(Animated, 'timing').mockReturnValue({
        start: () => {},
        stop: () => {},
        reset: () => {},
      } as unknown as Animated.CompositeAnimation);
      await act(async () => fireEvent.press(screen.getByTestId('home.day.prev')));
      expect(useStickyDate.getState().landing).toBe('2026-12-05');
      await act(async () => fireEvent.press(screen.getByTestId('home.day.open')));
      expect(mockPush).not.toHaveBeenCalledWith('/day-picker');
    } finally {
      timing?.mockRestore();
      mockReduceMotion = true;
    }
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

describe('claimsSwipe', () => {
  it('claims a move only past the tap slop and more sideways than vertical', () => {
    expect(claimsSwipe(9, 0)).toBe(true);
    expect(claimsSwipe(-30, 20)).toBe(true);
    expect(claimsSwipe(8, 0)).toBe(false);
    expect(claimsSwipe(20, 20)).toBe(false);
    expect(claimsSwipe(3, 60)).toBe(false);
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
