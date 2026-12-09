// DESIGN.md Illustration: the landmark sketches, hand-authored as pen-and-ink line
// drawings on a 120-unit square. Strokes carry the form: one ink weight, round caps,
// open paths whose corners overshoot or fall short, long lines bowing a few units. The
// wash is not a fill per shape: one or two loose blobs per subject, laid 3–6 units off
// register, spilling past the outline in places and leaving paper gaps, like a quick
// watercolour. Each stroke's `length` is its measured path length in units (rounded
// up), which the draw-in uses as its dash; re-measure when a path changes. One subject
// per sketch, at most 60 path commands of ink.
import type { LandmarkId } from '../platform/i18n';

export type SketchStroke = { d: string; length: number };
export type Sketch = { strokes: readonly SketchStroke[]; wash: readonly string[] };

export const SKETCH_VIEWBOX = 120;

export const LANDMARK_SKETCHES: Record<LandmarkId, Sketch> = {
  // Chùa Một Cột (One Pillar Pagoda), Hà Nội: the small hall under its upswept roof, on one pillar rising from a square lotus pond.
  'one-pillar-pagoda': {
    strokes: [
      {
        d: 'M48.6 25.8 Q60 24.6 71.6 25.2 M70.4 24.6 Q74 35.5 91 35 Q94.5 34 96.5 30 Q95.5 38.5 86 41.2 Q60 42.4 34.5 41.6 Q25 39 23.5 30.5 Q26 34.5 29 35.2 Q46 35.4 50.8 24.4',
        length: 174,
      },
      { d: 'M45.5 20.5 Q48 25.5 51 25.6 M69.5 25 Q72.5 25 75 20 M57.8 25.2 Q60 19 62.2 25', length: 24 },
      { d: 'M45 39.6 Q46.8 35.4 47.8 31.8 M75.2 39.4 Q73.2 35.2 72.4 31.6', length: 17 },
      {
        d: 'M40.6 41.6 Q39.6 50 41.2 59.4 M79.4 41.4 Q80.4 50 78.8 59.2 M54 58.4 L54.2 47.5 Q60 43 66 47.4 L65.8 58.2',
        length: 71,
      },
      { d: 'M31.2 58.9 Q60 57.4 88.8 58.4 M87.4 57.6 L85.2 63.8 Q60 64.9 34.4 64.2 L32.6 57.8', length: 122 },
      { d: 'M37.5 64.2 Q49.5 64.6 56.6 73 M82.8 64 Q70.8 64.6 63.4 73', length: 44 },
      { d: 'M57 72.6 Q58.2 84 57.2 96.4 M63 72.6 Q61.8 84 63 96.2', length: 48 },
      {
        d: 'M8.5 97.6 Q34 94.2 60 95.6 Q88 94.4 111.6 97.8 Q115 104.6 109 109.6 Q60 113.8 11.6 109.8 Q5 104.4 10.2 96.2',
        length: 230,
      },
      { d: 'M20 102.6 Q28.5 100.4 37.5 102.8', length: 18 },
      { d: 'M85 107.8 Q91.5 103.6 98.2 107.4 Q91.5 110.8 86.4 108.6', length: 27 },
    ],
    wash: [
      'M30 37.6 Q44 35.6 53.4 29.4 Q63 28.2 75 30.6 Q81 38.4 98.4 38.2 Q93 45.4 84.6 46.4 Q86 55 84.4 63 Q66 67.6 44 66.4 Q45.4 56 44.8 47.2 Q33 45.8 30 37.6 Z',
      'M24 101.6 Q46 97.4 70 100.4 Q93 98.6 115.4 102 Q116.6 109.6 110.4 114 Q74 117.4 30 114.6 Q19.6 109.4 24 101.6 Z',
    ],
  },
  // Big Ben (the Elizabeth Tower), London: spire, belfry, clock stage and shaft.
  'big-ben': {
    strokes: [
      { d: 'M60.3 3.4 Q59.8 7.5 60.1 11.6 M52.2 33.6 Q56.4 22 60.2 10.8 Q63.8 21.5 68.1 33.9', length: 57 },
      {
        d: 'M49.6 33.4 Q50.4 29.6 50.2 25.4 M70.6 33.2 Q69.7 29.4 70.1 25.6 M57.2 27.9 L60.2 22.8 L62.6 27.2',
        length: 27,
      },
      {
        d: 'M47.8 33.2 Q60 32.4 72.4 33.1 M49.7 31.8 Q48.8 39 49.9 45.6 M70.7 32 Q71.6 38.8 70.5 45.4 M55 37.4 L55.3 42.6 M60.2 36.8 L60.1 42.9 M65.3 37.3 L65 42.4',
        length: 69,
      },
      {
        d: 'M44.4 45.6 Q60 44.6 76.2 45.2 M46.1 43.6 Q44.4 58.4 46.5 74 M74.3 43.8 Q76 58.6 73.8 73.8 M45.2 72.9 Q60 73.8 75 72.4 M46.2 44 L45.5 39.2 M74.3 44 L75 39.4',
        length: 132,
      },
      {
        d: 'M70.6 57.6 C71 63.6 66.4 69 60.4 69.2 C54.4 69.2 50 64.6 50.1 58.8 C50.2 53 54.8 48.4 60.6 48.6 C66.4 48.8 70.6 53.4 70.4 60.4',
        length: 68,
      },
      { d: 'M60.2 58.8 L60 51.8 M60.2 58.8 L65.2 61.6', length: 13 },
      { d: 'M47.8 73.4 Q45.4 91 48.4 109.2 M72.8 73.2 Q75.2 90.6 72.2 109.4', length: 73 },
      { d: 'M47.2 86.4 Q60 85.6 73.6 86.2 M47.6 98.4 Q60 97.6 73.4 98.2', length: 53 },
      { d: 'M24 109.4 Q42 107.4 60 108.4 Q78 109.4 96 108.2', length: 73 },
    ],
    wash: [
      'M58.4 21 Q66 29.6 71.4 36.4 Q79.4 42.6 80.2 52.4 Q81.4 66 78.4 76.4 Q79.6 94 77.6 112.6 Q64 114 52.4 112.2 Q51 96 52.8 80.6 Q48.4 70 50.8 60.4 Q49.8 47.4 54.8 38.6 Q54.2 29.6 58.4 21 Z M73.2 61.4 C73.2 67.6 68.2 72.4 62 72.4 C55.8 72.4 50.8 67.6 50.8 61.4 C50.8 55.2 55.8 50.2 62 50.2 C68.2 50.2 73.2 55.2 73.2 61.4 Z',
      'M33 112.4 Q52 109 70 111.4 Q54 115 33 112.4 Z',
    ],
  },
};
