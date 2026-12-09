// DESIGN.md Illustration + Motion: the sketch data stays within its budget, and the
// draw-in runs once, only when Reduce Motion is known to be off.
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';

import { LANGUAGE_LANDMARKS, type LandmarkId } from '../platform/i18n';
import {
  DRAW_IN_MS,
  LandmarkSketch,
  sketchTimeline,
  strokeRange,
  TILE_STAGGER_MS,
  useSketchTimeline,
  WASH_AT,
  WASH_IN_MS,
} from './landmark-sketch';
import { LANDMARK_SKETCHES } from './landmark-sketches';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));

type HostNode = { type: string; props: Record<string, unknown>; children: (HostNode | string)[] };
const hostNodes = (node: HostNode | string): HostNode[] =>
  typeof node === 'string' ? [] : [node, ...node.children.flatMap(hostNodes)];
const paths = () => hostNodes(screen.root as unknown as HostNode).filter((node) => node.type === 'RNSVGPath');
const isEnabled = jest.mocked(AccessibilityInfo.isReduceMotionEnabled);
const hidden = { includeHiddenElements: true } as const;

afterEach(() => jest.restoreAllMocks());

describe('landmark sketch data', () => {
  it.each(Object.entries(LANDMARK_SKETCHES))('%s: under 60 path commands, measured strokes, a wash', (_, sketch) => {
    const commands = sketch.strokes.map(({ d }) => (d.match(/[MLQCZ]/g) ?? []).length).reduce((a, b) => a + b, 0);
    expect(commands).toBeLessThanOrEqual(60);
    // One or two loose blobs, never a fill per closed shape.
    expect(sketch.wash.length).toBeGreaterThanOrEqual(1);
    expect(sketch.wash.length).toBeLessThanOrEqual(2);
    for (const { d, length } of sketch.strokes) {
      expect(d).toMatch(/^M/);
      expect(Number.isInteger(length) && length > 0).toBe(true);
    }
  });

  it('strokes are drawn by hand: open paths, the pen never closing a ruler rectangle', () => {
    for (const sketch of Object.values(LANDMARK_SKETCHES)) {
      for (const { d } of sketch.strokes) expect(d).not.toMatch(/Z/);
    }
  });

  it('every language landmark has a sketch', () => {
    for (const id of Object.values(LANGUAGE_LANDMARKS)) expect(LANDMARK_SKETCHES[id as LandmarkId]).toBeDefined();
  });
});

// Two sketches on one timeline, as the language grid shows them.
function Pair({ drawIn = true }: { drawIn?: boolean }) {
  const progress = useSketchTimeline(2, drawIn);
  return (
    <View>
      <LandmarkSketch id="one-pillar-pagoda" progress={progress(0)} testID="a" />
      <LandmarkSketch id="big-ben" progress={progress(1)} testID="b" />
    </View>
  );
}

// Animation frames under the test's control.
function controlFrames() {
  const frames: (() => void)[] = [];
  jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.push(() => callback(0));
    return frames.length;
  });
  jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});
  return { present: () => act(async () => frames.splice(0).forEach((frame) => frame())) };
}

const dashed = () => paths().filter((p) => p.props.strokeDasharray !== undefined);
const allStrokes = LANDMARK_SKETCHES['one-pillar-pagoda'].strokes.length + LANDMARK_SKETCHES['big-ben'].strokes.length;

describe('sketchTimeline', () => {
  it('staggers sketches 60ms apart on one clock and fits the budget', () => {
    const two = sketchTimeline(2);
    expect(two.totalMs).toBe(TILE_STAGGER_MS + DRAW_IN_MS);
    expect(two.ink(0)[0]).toBe(0);
    expect(two.ink(1)[0] * two.totalMs).toBeCloseTo(60);
    expect((two.ink(1)[1] - two.ink(1)[0]) * two.totalMs).toBeCloseTo(DRAW_IN_MS);
    expect(two.wash(0)[0] * two.totalMs).toBeCloseTo(Math.round(DRAW_IN_MS * WASH_AT));
    expect((two.wash(1)[1] - two.wash(1)[0]) * two.totalMs).toBeCloseTo(WASH_IN_MS);
    for (let count = 1; count <= 4; count++) {
      const timeline = sketchTimeline(count);
      expect(timeline.totalMs).toBeLessThanOrEqual(800);
      expect(timeline.ink(count - 1)[1]).toBeLessThanOrEqual(1);
      expect(timeline.wash(count - 1)[1]).toBeLessThanOrEqual(1);
    }
  });

  it('gives each stroke its own slice of the progress, in order, each 60 % long', () => {
    const n = 5;
    const ranges = Array.from({ length: n }, (_, i) => strokeRange(i, n));
    expect(ranges[0]).toEqual([0, 0.6]);
    for (let i = 1; i < n; i++) {
      expect(ranges[i][0]).toBeGreaterThan(ranges[i - 1][0]);
      expect(ranges[i][1] - ranges[i][0]).toBeCloseTo(0.6);
      expect(ranges[i][1]).toBeLessThanOrEqual(1);
    }
  });
});

describe('useSketchTimeline', () => {
  it('derives each sketch from the shared values: the second starts 60ms in, the wash from 55 % of its ink', async () => {
    isEnabled.mockResolvedValue(false);
    const timing = jest.spyOn(Animated, 'timing');
    const frames = controlFrames();
    const { result } = await renderHook(() => useSketchTimeline(2, true));
    await frames.present();
    await frames.present();
    const [ink, wash] = timing.mock.calls.map(([value]) => value as Animated.Value);
    const { totalMs } = sketchTimeline(2);
    const read = (node: Animated.AnimatedInterpolation<number>) =>
      (node as unknown as { __getValue: () => number }).__getValue();
    const [first, second] = [result.current(0), result.current(1)];
    ink.setValue(60 / totalMs);
    expect(read(second!.ink)).toBe(0);
    expect(read(first!.ink)).toBeGreaterThan(0);
    ink.setValue(1);
    expect(read(first!.ink)).toBe(1);
    expect(read(second!.ink)).toBe(1);
    wash.setValue((Math.round(DRAW_IN_MS * WASH_AT) - 1) / totalMs);
    expect(read(first!.wash)).toBe(0);
    wash.setValue(1);
    expect(read(second!.wash)).toBe(1);
    isEnabled.mockReset();
    isEnabled.mockResolvedValue(false);
  });
});

describe('LandmarkSketch on the shared timeline', () => {
  it('hides every stroke until the OS answers and the screen is on show, then runs ONE timeline', async () => {
    let answer: (value: boolean) => void = () => {};
    isEnabled.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const timing = jest.spyOn(Animated, 'timing');
    const delay = jest.spyOn(Animated, 'delay');
    const frames = controlFrames();
    await render(<Pair />);
    // First frame: dashed and fully offset (no ink), washes at 0.
    expect(dashed()).toHaveLength(allStrokes);
    for (const path of dashed()) expect(path.props.strokeDashoffset).toBe((path.props.strokeDasharray as number[])[0]);
    expect(StyleSheet.flatten(screen.getByTestId('b.wash', hidden).props.style).opacity).toBe(0);
    await act(async () => answer(false));
    expect(timing).not.toHaveBeenCalled();
    await frames.present();
    expect(timing).not.toHaveBeenCalled();
    await frames.present();
    // One ink value (JS driver) and one wash value (native driver) for both sketches; no per-sketch delays.
    expect(timing).toHaveBeenCalledTimes(2);
    expect(timing.mock.calls.map(([, config]) => [config.duration, config.useNativeDriver])).toEqual([
      [TILE_STAGGER_MS + DRAW_IN_MS, false],
      [TILE_STAGGER_MS + DRAW_IN_MS, true],
    ]);
    expect(delay).not.toHaveBeenCalled();
  });

  it('plays once: a re-render does not restart it', async () => {
    isEnabled.mockResolvedValueOnce(false);
    const timing = jest.spyOn(Animated, 'timing');
    const frames = controlFrames();
    const view = await render(<Pair />);
    await frames.present();
    await frames.present();
    await view.rerender(<Pair />);
    await frames.present();
    expect(timing).toHaveBeenCalledTimes(2);
  });

  it('under Reduce Motion draws the finished sketches with plain strokes, without waiting for a frame', async () => {
    isEnabled.mockResolvedValueOnce(true);
    const timing = jest.spyOn(Animated, 'timing');
    controlFrames();
    await render(<Pair />);
    expect(dashed()).toHaveLength(0);
    expect(paths().filter((p) => p.props.stroke !== undefined)).toHaveLength(allStrokes);
    expect(StyleSheet.flatten(screen.getByTestId('a.wash', hidden).props.style).opacity).toBe(1);
    expect(timing).not.toHaveBeenCalled();
  });

  it('with drawIn off shows the finished sketches whatever the setting', async () => {
    isEnabled.mockResolvedValueOnce(false);
    const timing = jest.spyOn(Animated, 'timing');
    const frames = controlFrames();
    await render(<Pair drawIn={false} />);
    await frames.present();
    await frames.present();
    expect(dashed()).toHaveLength(0);
    expect(timing).not.toHaveBeenCalled();
  });

  it('is decorative: hidden from assistive tech', async () => {
    await render(<LandmarkSketch id="big-ben" progress={null} testID="s" />);
    expect(screen.queryByTestId('s')).toBeNull();
    expect(screen.getByTestId('s', hidden).props.accessibilityElementsHidden).toBe(true);
  });
});
