// DESIGN.md Flags: a currency's country as a small round mark with a hairline ring,
// drawn (never an emoji) and simplified to read at 20dp: Viet Nam is the red disc with
// the yellow five-point star; the United States is the stripes with a blue canton (no
// stars, which vanish at this size). The flag colours are the flags' own, not theme
// tokens, and stay the same in dark mode; the ring follows the theme. Decorative: the
// code or name beside the flag carries the meaning for assistive tech.
import { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import type { FlagId } from '../platform/format';
import { useTheme } from './theme';

const VN_RED = '#DA251D';
const VN_YELLOW = '#FFDA00';
const US_RED = '#B22234';
const US_WHITE = '#FFFFFF';
const US_BLUE = '#3C3B6E';

// 24-unit box; the disc fills it inside the ring.
const STAR =
  'M12 6.8 L13.35 10.74 L17.52 10.81 L14.19 13.31 L15.41 17.29 L12 14.9 L8.59 17.29 L9.81 13.31 L6.48 10.81 L10.65 10.74 Z';
const US_BANDS = 7;
const BAND = 24 / US_BANDS;

function Drawing({ id, clip }: { id: FlagId; clip: string }) {
  if (id === 'vn') {
    return (
      <G>
        <Circle cx={12} cy={12} r={12} fill={VN_RED} />
        <Path d={STAR} fill={VN_YELLOW} />
      </G>
    );
  }
  return (
    <G clipPath={`url(#${clip})`}>
      <Rect width={24} height={24} fill={US_WHITE} />
      {Array.from({ length: Math.ceil(US_BANDS / 2) }, (_, i) => (
        <Rect key={i} y={i * 2 * BAND} width={24} height={BAND} fill={US_RED} />
      ))}
      <Rect width={12} height={BAND * 4} fill={US_BLUE} />
    </G>
  );
}

export function Flag({ id, size = 20, testID }: { id: FlagId; size?: number; testID?: string }) {
  const { colors } = useTheme();
  // useId output contains ':' which breaks `url(#…)` references.
  const clip = `flag-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={testID}
    >
      <Defs>
        <ClipPath id={clip}>
          <Circle cx={12} cy={12} r={12} />
        </ClipPath>
      </Defs>
      <Drawing id={id} clip={clip} />
      <Circle
        cx={12}
        cy={12}
        r={11.5}
        fill="none"
        stroke={colors.borderHairline}
        strokeWidth={1}
        testID={testID ? `${testID}.ring` : undefined}
      />
    </Svg>
  );
}
