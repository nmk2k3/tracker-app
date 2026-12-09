// DESIGN.md Illustration + Motion: landmark sketches that draw themselves in, all on ONE
// timeline. `useSketchTimeline` (owned by the grid that shows the sketches) runs two
// shared values once, from the frame the screen is first on show: `ink` on the JS driver
// (stroke dash offsets cannot run natively) and `wash` on the native driver (opacity).
// Each sketch derives its own slice by interpolation, its stagger built into the input
// range, so neighbouring sketches start TILE_STAGGER_MS apart and every stroke of every
// sketch updates in the same frame. Within a sketch, stroke i of n draws over its own
// part of the sketch's progress, like a pen; the wash fades in while the last strokes
// settle. Under Reduce Motion the finished drawings show at once. Until the OS answers
// the Reduce Motion query the strokes stay hidden, so nothing flashes in finished and
// then restarts. Decorative: the tile's label carries the meaning.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import type { LandmarkId } from '../platform/i18n';
import { LANDMARK_SKETCHES, SKETCH_VIEWBOX } from './landmark-sketches';
import { useTheme } from './theme';
import { useAfterFirstFrame } from './use-after-first-frame';
import { useReduceMotionSetting } from './use-reduce-motion';

/** One sketch's ink, from its first stroke to its last. */
export const DRAW_IN_MS = 550;
export const WASH_IN_MS = 240;
/** A sketch's wash starts when its ink is this far through. */
export const WASH_AT = 0.55;
/** Between neighbouring sketches' starts. */
export const TILE_STAGGER_MS = 60;
export const DRAW_EASING = Easing.out(Easing.cubic);
/** The ink line, in sketch units: about 2dp at the 96dp tile size. */
export const SKETCH_STROKE = 2.4;
/** The wash is one colour (`empty-day`, the notebook's highlighter amber) kept faint. */
export const WASH_OPACITY = { light: 0.26, dark: 0.2 } as const;
/**
 * Stroke i of n draws over [i/n · SPREAD, 1 − SPREAD + i/n · SPREAD] of its sketch's
 * progress: each stroke takes 60 % of the time and starts a little after the one before.
 */
export const STROKE_SPREAD = 0.4;

export function strokeRange(index: number, count: number): [number, number] {
  const start = (index / count) * STROKE_SPREAD;
  return [start, 1 - STROKE_SPREAD + start];
}

/** The whole timeline for `count` sketches, and each one's ink and wash slice of it (0–1). */
export function sketchTimeline(count: number) {
  const washEnd = Math.round(DRAW_IN_MS * WASH_AT) + WASH_IN_MS;
  const totalMs = (Math.max(count, 1) - 1) * TILE_STAGGER_MS + Math.max(DRAW_IN_MS, washEnd);
  const at = (ms: number) => ms / totalMs;
  return {
    totalMs,
    ink: (index: number): [number, number] => [at(index * TILE_STAGGER_MS), at(index * TILE_STAGGER_MS + DRAW_IN_MS)],
    wash: (index: number): [number, number] => {
      const start = index * TILE_STAGGER_MS + Math.round(DRAW_IN_MS * WASH_AT);
      return [at(start), at(start + WASH_IN_MS)];
    },
  };
}

// An ease-out quad as points, because native-driven interpolation is piecewise linear.
const WASH_CURVE = [0, 0.25, 0.5, 0.75, 1];
const WASH_EASED = WASH_CURVE.map((t) => 1 - (1 - t) ** 2);

export type SketchProgress = {
  ink: Animated.AnimatedInterpolation<number>;
  wash: Animated.AnimatedInterpolation<number>;
};

/**
 * The one draw-in timeline for `count` sketches shown together. Returns each sketch's
 * progress, or null when it should show finished (Reduce Motion, or `drawIn` false, e.g.
 * when the user comes back to the screen). Plays once, from the first frame the screen
 * is on show; an interruption finishes the drawings rather than leaving them half drawn.
 */
export function useSketchTimeline(count: number, drawIn: boolean): (index: number) => SketchProgress | null {
  const reduceMotion = useReduceMotionSetting();
  const onScreen = useAfterFirstFrame();
  const [ink] = useState(() => new Animated.Value(drawIn ? 0 : 1));
  const [wash] = useState(() => new Animated.Value(drawIn ? 0 : 1));
  const played = useRef(!drawIn);
  const timeline = useMemo(() => sketchTimeline(count), [count]);

  useEffect(() => {
    if (reduceMotion === null || played.current) return;
    if (reduceMotion) {
      played.current = true;
      // Finished, so a later switch back to animated paths still shows the drawings.
      ink.setValue(1);
      wash.setValue(1);
      return;
    }
    // Strokes stay hidden until the screen is on show; the timeline starts from there.
    if (!onScreen) return;
    played.current = true;
    const run = Animated.parallel([
      Animated.timing(ink, { toValue: 1, duration: timeline.totalMs, easing: Easing.linear, useNativeDriver: false }),
      Animated.timing(wash, { toValue: 1, duration: timeline.totalMs, easing: Easing.linear, useNativeDriver: true }),
    ]);
    run.start();
    // Interrupted (the setting changed, or the screen left): finish, never stay half drawn.
    return () => {
      run.stop();
      ink.setValue(1);
      wash.setValue(1);
    };
  }, [reduceMotion, onScreen, timeline, ink, wash]);

  const slices = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => {
        const [washStart, washEnd] = timeline.wash(index);
        return {
          ink: ink.interpolate({
            inputRange: timeline.ink(index),
            outputRange: [0, 1],
            easing: DRAW_EASING,
            extrapolate: 'clamp',
          }),
          wash: wash.interpolate({
            inputRange: WASH_CURVE.map((t) => washStart + t * (washEnd - washStart)),
            outputRange: WASH_EASED,
            extrapolate: 'clamp',
          }),
        };
      }),
    [count, timeline, ink, wash],
  );

  const animate = drawIn && reduceMotion !== true;
  return (index) => (animate ? (slices[index] ?? null) : null);
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const hidden = {
  accessible: false,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;

export function LandmarkSketch({
  id,
  size = 96,
  progress,
  testID,
}: {
  id: LandmarkId;
  size?: number;
  /** This sketch's slice of a shared timeline; null draws it finished. */
  progress: SketchProgress | null;
  testID?: string;
}) {
  const { scheme, colors } = useTheme();
  const sketch = LANDMARK_SKETCHES[id];

  // Built once per sketch and timeline, not on every render (a language switch re-renders the tile).
  const offsets = useMemo(
    () =>
      progress
        ? sketch.strokes.map(({ length }, index) =>
            progress.ink.interpolate({
              inputRange: strokeRange(index, sketch.strokes.length),
              outputRange: [length + 1, 0],
              extrapolate: 'clamp',
            }),
          )
        : null,
    [sketch, progress],
  );

  const box = `0 0 ${SKETCH_VIEWBOX} ${SKETCH_VIEWBOX}`;
  const stroke = {
    fill: 'none',
    stroke: colors.inkPrimary,
    strokeWidth: SKETCH_STROKE,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;

  return (
    <View style={{ width: size, height: size }} testID={testID} {...hidden}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: progress ? progress.wash : 1 }]}
        testID={testID ? `${testID}.wash` : undefined}
      >
        <Svg width={size} height={size} viewBox={box}>
          <G fill={colors.emptyDay} fillOpacity={WASH_OPACITY[scheme]}>
            {sketch.wash.map((d) => (
              <Path key={d} d={d} fillRule="evenodd" />
            ))}
          </G>
        </Svg>
      </Animated.View>
      <Svg width={size} height={size} viewBox={box} style={StyleSheet.absoluteFill}>
        {sketch.strokes.map(({ d, length }, index) =>
          offsets ? (
            <AnimatedPath
              key={d}
              d={d}
              {...stroke}
              // One dash as long as the stroke (plus a unit, so no sliver shows), slid along it.
              strokeDasharray={[length + 1, length + 1]}
              strokeDashoffset={offsets[index]}
            />
          ) : (
            <Path key={d} d={d} {...stroke} />
          ),
        )}
      </Svg>
    </View>
  );
}
