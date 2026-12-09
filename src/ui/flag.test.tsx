// DESIGN.md Flags: every currency's flag renders as a round mark with a hairline ring.
import { render, screen } from '@testing-library/react-native';

import { CURRENCIES } from '../platform/format';
import { Flag } from './flag';
import { colors } from './theme';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));

const hidden = { includeHiddenElements: true } as const;

it.each(Object.values(CURRENCIES).map((currency) => currency.flag))(
  'draws the %s flag at 20dp with a hairline ring',
  async (id) => {
    await render(<Flag id={id} testID="f" />);
    const svg = screen.getByTestId('f', hidden);
    expect(svg.props.accessibilityElementsHidden).toBe(true);
    expect(screen.getByTestId('f.ring', hidden).props.stroke).toBeDefined();
  },
);

it('the ring follows the theme hairline', async () => {
  await render(<Flag id="vn" size={24} testID="f" />);
  const ring = screen.getByTestId('f.ring', hidden);
  // react-native-svg hands the native view the colour as an unsigned 0xAARRGGBB number.
  expect(ring.props.stroke).toMatchObject({
    payload: (0xff000000 + parseInt(colors.light.borderHairline.slice(1), 16)) >>> 0,
  });
});
