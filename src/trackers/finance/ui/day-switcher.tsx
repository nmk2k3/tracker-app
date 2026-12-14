// The Home day switcher (CAP-2, AD-7): the sticky date, centred in the Home header, the
// day new entries go to. One compact 40dp pill: "‹" a day back, the day in the middle
// ("Hôm nay 11/12"; a weekday further back), "›" a day forward. The middle is a
// swiper: a strip of three days that follows the finger, so the day before or after
// slides in beside the current one; past 48dp (or a flick) it settles on that day, with a
// rubber band at today (the future cannot be logged, AD-7). Tapping the day opens the
// month picker. No fill and no outline: the day sits on the page like the title, its
// slot only as wide as the longest day label, with the arrows hugging the words (their 48dp
// targets reach outwards).
// Away from today "↺" appears at the end of the header in a reserved slot, so nothing
// moves. Every change writes the sticky date as it lands (AD-7 writers).
// Under Reduce Motion the day changes in place, without the slide.
// Home scrolls, so the swiper claims a touch only once it moves sideways: a vertical drag
// that starts on the day scrolls the page, and a tap goes through a press handler that
// never blocks the native scroll.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, Text, View, type PanResponderCallbacks } from 'react-native';

import { formatDate, parseLocalDate } from '../../../platform/format';
import { useT } from '../../../platform/i18n';
import { Icon } from '../../../ui/icons';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';
import { useReduceMotion } from '../../../ui/use-reduce-motion';
import { addDays, today as calendarToday } from '../app/calendar';
import { useStickyDate } from './sticky-date';

/** The pill as drawn: compact, for the Home header. The arrows keep 48dp targets. */
export const DAY_SWITCHER_HEIGHT = 40;
const ARROW_WIDTH = 48;
/** The day's slot before the labels are measured, and its cap with large text (the label then scales down). */
const LABEL_FALLBACK = 112;
const LABEL_MAX = 168;
/** A day of the month and a month with two digits each, the widest the date can be. */
const WIDEST_DAY = '12-28';
/** How far a drag must go, or how fast, to move a day. */
const SWIPE_DISTANCE = 48;
const SWIPE_VELOCITY = 0.5;
/** Movement under this, in both axes, is a tap. */
const TAP_SLOP = 8;

const RELATIVE = ['today', 'yesterday', 'dayBefore'] as const;

/** The day's two parts: a relative word for the last three days, else the weekday; then the date. */
export function dayParts(
  date: string,
  today: string,
): { primary: { key: string } | { weekday: number }; secondary: 'short' | 'shortYear' } {
  const back = RELATIVE.findIndex((_, offset) => addDays(today, -offset) === date);
  const sameYear = parseLocalDate(date).year === parseLocalDate(today).year;
  if (back >= 0) return { primary: { key: `finance.entry.date.${RELATIVE[back]}` }, secondary: 'short' };
  return { primary: { weekday: parseLocalDate(date).weekday }, secondary: sameYear ? 'short' : 'shortYear' };
}

/** Whether a move claims the swipe: past the tap slop and more sideways than up or down. */
export function claimsSwipe(dx: number, dy: number): boolean {
  return Math.abs(dx) > TAP_SLOP && Math.abs(dx) > Math.abs(dy);
}

/** Where the strip sits under a drag: with the finger, but only a 0.15× rubber band towards the future at today. */
export function followed(dx: number, atToday: boolean): number {
  return dx < 0 && atToday ? dx * 0.15 : dx;
}

/** The day a swipe lands on: -1 back, +1 forward, never past today. Null when it does not move. */
export function swipeTarget(date: string, today: string, dx: number, vx: number): string | null {
  const far = Math.abs(dx) >= SWIPE_DISTANCE || Math.abs(vx) >= SWIPE_VELOCITY;
  if (!far || dx === 0) return null;
  const next = addDays(date, dx > 0 ? -1 : 1);
  return next > today ? null : next;
}

export function DaySwitcher({ onOpenCalendar }: { onOpenCalendar: () => void }) {
  const t = useT();
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const date = useStickyDate((state) => state.date);
  const landing = useStickyDate((state) => state.landing);
  const select = useStickyDate((state) => state.select);
  const land = useStickyDate((state) => state.land);
  const today = calendarToday();
  const isToday = date === today;
  // The › arrow, like the fill, follows the day being slid to.
  const canGoForward = (landing ?? date) < today;

  // One strip position per day: the strip is remounted for each day (below) with a fresh
  // value at 0, in the same render that changes the day, so no frame ever shows the new
  // day off-centre or the old day snapping back. The arrows and the touch surface stay
  // mounted, so a tap or drag that starts during a slide is not cut off by the remount.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a fresh value for each day, on purpose
  const x = useMemo(() => new Animated.Value(0), [date]);
  const [slot, setSlot] = useState(0);
  // The widest label any day of this year could show, measured off screen: the day's slot
  // takes that width, so the arrows hug the words and never move as the days change.
  const [labelWidth, setLabelWidth] = useState(0);
  // 1 from the start of a slide until the new day has been drawn: input in that window is
  // queued, never dropped. Held in an Animated value so a handler reads it at once, not
  // as of its last render. `pending` holds that one queued step (±1, else 0).
  const [sliding] = useState(() => new Animated.Value(0));
  const [pending] = useState(() => new Animated.Value(0));
  const isSliding = () => {
    let value = 0;
    sliding.stopAnimation((now) => {
      value = now;
    });
    return value === 1;
  };

  /** Slides to the day `direction` away (+1 forward), then writes it. */
  const commit = (direction: 1 | -1) => {
    if (isSliding()) {
      pending.setValue(direction);
      return;
    }
    const next = addDays(date, direction);
    if (next > today) return;
    if (reduceMotion || slot === 0) {
      select(next);
      return;
    }
    sliding.setValue(1);
    land(next);
    Animated.timing(x, {
      toValue: -direction * slot,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) select(next);
      else sliding.setValue(0);
    });
  };

  // After each day change, once the new day has been drawn: the slide is over, and a step
  // queued during it slides on.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      sliding.setValue(0);
      pending.stopAnimation((step) => {
        if (step !== 1 && step !== -1) return;
        pending.setValue(0);
        commit(step);
      });
    });
    return () => cancelAnimationFrame(frame);
    // Only on a new day: `commit` is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const springBack = () => Animated.spring(x, { toValue: 0, speed: 20, bounciness: 4, useNativeDriver: true }).start();
  // The gesture's handlers, rebuilt each render so they see the current day.
  const gesture: PanResponderCallbacks = {
    // Only a sideways move claims the touch (from the press handler underneath, which
    // gives it up); a vertical one is left to the page's scroll.
    onMoveShouldSetPanResponder: (_, g) => claimsSwipe(g.dx, g.dy),
    onPanResponderMove: (_, g) => {
      if (reduceMotion || isSliding()) return;
      x.setValue(followed(g.dx, isToday));
    },
    onPanResponderRelease: (_, g) => {
      const far = Math.abs(g.dx) >= SWIPE_DISTANCE || Math.abs(g.vx) >= SWIPE_VELOCITY;
      if (isSliding()) {
        if (far) commit(g.dx > 0 ? -1 : 1);
        return;
      }
      if (swipeTarget(date, today, g.dx, g.vx)) commit(g.dx > 0 ? -1 : 1);
      else springBack();
    },
    onPanResponderTerminate: () => {
      if (!isSliding()) springBack();
    },
  };
  // One responder for the switcher's life, so a gesture that spans a re-render (the day
  // landing mid-drag) keeps its own position and is never mistaken for a tap.
  const latest = useRef(gesture);
  useLayoutEffect(() => {
    latest.current = gesture;
  });
  // eslint-disable-next-line react-hooks/refs -- the handlers read `latest` only when a gesture fires, never while rendering
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (event, state) =>
        latest.current.onMoveShouldSetPanResponder?.(event, state) ?? false,
      onPanResponderMove: (event, state) => latest.current.onPanResponderMove?.(event, state),
      onPanResponderRelease: (event, state) => latest.current.onPanResponderRelease?.(event, state),
      onPanResponderTerminate: (event, state) => latest.current.onPanResponderTerminate?.(event, state),
    }),
  );

  const label = (day: string) => {
    const parts = dayParts(day, today);
    const primary = 'key' in parts.primary ? t(parts.primary.key) : t(`core.format.weekday.${parts.primary.weekday}`);
    return { primary, secondary: formatDate(day, parts.secondary) };
  };
  const current = label(date);
  const spoken = t('finance.home.day.spoken', { day: current.primary, date: formatDate(date, 'weekdayShort') });
  const ink = colors.inkPrimary;
  const days = [addDays(date, -1), date, addDays(date, 1)];
  const widest = formatDate(`${parseLocalDate(date).year}-${WIDEST_DAY}`, dayParts(date, today).secondary);
  const samples = [
    ...RELATIVE.map((word) => t(`finance.entry.date.${word}`)),
    ...[0, 1, 2, 3, 4, 5, 6].map((weekday) => t(`core.format.weekday.${weekday}`)),
  ];
  const middle = labelWidth > 0 ? Math.min(Math.ceil(labelWidth) + 8, LABEL_MAX) : LABEL_FALLBACK;

  const arrow = (direction: -1 | 1) => {
    const enabled = direction === -1 || canGoForward;
    return (
      <TapTarget
        accessibilityRole="button"
        accessibilityLabel={t(direction === -1 ? 'finance.home.day.previous' : 'finance.home.day.next')}
        disabled={!enabled}
        onPress={() => commit(direction)}
        // The caret sits at the inner edge of its target, next to the day.
        style={{
          width: ARROW_WIDTH,
          alignItems: direction === -1 ? 'flex-end' : 'flex-start',
          justifyContent: 'center',
        }}
        testID={direction === -1 ? 'home.day.prev' : 'home.day.next'}
      >
        <Icon
          name={direction === -1 ? 'caret-left' : 'caret-right'}
          color={enabled ? ink : colors.inkDisabled}
          size={18}
        />
      </TapTarget>
    );
  };

  return (
    <View testID="home.day">
      {/* The measuring column: never seen, never read out. Wide enough that no label wraps. */}
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', left: 0, top: 0, width: 1000, opacity: 0 }}
      >
        <View
          onLayout={(event) => setLabelWidth(event.nativeEvent.layout.width)}
          style={{ alignSelf: 'flex-start' }}
          testID="home.day.measure"
        >
          {samples.map((word) => (
            <DayLabel key={word} primary={word} secondary={widest} measure />
          ))}
        </View>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          width: middle + 2 * ARROW_WIDTH,
          height: DAY_SWITCHER_HEIGHT,
        }}
        testID="home.day.pill"
      >
        {arrow(-1)}
        <View
          {...responder.panHandlers}
          onLayout={(event) => setSlot(event.nativeEvent.layout.width)}
          // Clipped, so the days never slide over the arrows.
          style={{ flex: 1, alignSelf: 'stretch', overflow: 'hidden' }}
          testID="home.day.swipe"
        >
          {/* The tap: a plain press with no highlight, so a swipe never flashes one. It
              yields to the swipe above and, on Android, to the page's native scroll. */}
          <Pressable
            accessible
            accessibilityRole="button"
            accessibilityLabel={spoken}
            accessibilityHint={t('finance.home.day.open')}
            onAccessibilityTap={onOpenCalendar}
            onPress={() => {
              if (!isSliding()) onOpenCalendar();
            }}
            style={{ flex: 1 }}
            testID="home.day.open"
          >
            <Animated.View key={date} style={{ flex: 1, transform: [{ translateX: x }] }}>
              {days.map((day, index) =>
                index === 2 && day > today ? null : (
                  <View
                    key={day}
                    accessibilityElementsHidden={index !== 1}
                    importantForAccessibility={index === 1 ? 'auto' : 'no-hide-descendants'}
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: (index - 1) * slot,
                      width: slot,
                      justifyContent: 'center',
                    }}
                  >
                    <DayLabel {...(index === 1 ? current : label(day))} live={index === 1} />
                  </View>
                ),
              )}
            </Animated.View>
          </Pressable>
        </View>
        {arrow(1)}
      </View>
    </View>
  );
}

/**
 * "↺" (spoken "Về hôm nay"), a round icon button at the end of the Home header: shown while
 * the sticky date is not today, and puts it back. Its slot is always laid out, so the
 * header never moves.
 */
export function BackToToday() {
  const t = useT();
  const { colors, radius } = useTheme();
  const date = useStickyDate((state) => state.date);
  const landing = useStickyDate((state) => state.landing);
  const resetToToday = useStickyDate((state) => state.resetToToday);
  // Follows the day being slid to, so it shows or hides with the motion.
  const hidden = (landing ?? date) === calendarToday();
  const label = t('finance.home.backToToday');
  return (
    <View
      pointerEvents={hidden ? 'none' : 'auto'}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={hidden}
      style={{ opacity: hidden ? 0 : 1 }}
      testID="home.day.resetSlot"
    >
      <TapTarget accessibilityRole="button" accessibilityLabel={label} onPress={resetToToday} testID="home.day.today">
        <View
          style={{
            width: DAY_SWITCHER_HEIGHT,
            height: DAY_SWITCHER_HEIGHT,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: colors.borderHairline,
            backgroundColor: colors.surfaceRaised,
          }}
        >
          <Icon name="arrow-counter-clockwise" color={colors.accent} size={18} />
        </View>
      </TapTarget>
    </View>
  );
}

/**
 * The day as one line of two spans, the word in 600 and the date in ink-secondary. With
 * large text the whole line scales down to fit the pill's fixed height rather than cutting
 * the date off.
 */
function DayLabel({
  primary,
  secondary,
  live = false,
  measure = false,
}: {
  primary: string;
  secondary: string;
  live?: boolean;
  /** Drawn at full size for the measuring column. */
  measure?: boolean;
}) {
  const { colors, typography } = useTheme();
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit={!measure}
      minimumFontScale={0.6}
      style={[typography.label, { color: colors.inkPrimary, textAlign: 'center' }]}
    >
      <Text style={{ fontWeight: '600' }} testID={live ? 'home.day.primary' : undefined}>
        {primary}
      </Text>
      {'  '}
      <Text style={{ color: colors.inkSecondary }} testID={live ? 'home.day.secondary' : undefined}>
        {secondary}
      </Text>
    </Text>
  );
}
