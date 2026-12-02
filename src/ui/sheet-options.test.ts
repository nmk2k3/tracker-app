import { sheetOptions } from './sheet-options';
import { themeFor } from './theme';

describe('sheetOptions', () => {
  it('presents a native form sheet with a grabber, lg corners and the raised surface', () => {
    expect(sheetOptions(themeFor('light'))).toEqual({
      presentation: 'formSheet',
      headerShown: false,
      sheetAllowedDetents: 'fitToContents',
      sheetGrabberVisible: true,
      sheetCornerRadius: 20,
      contentStyle: { backgroundColor: '#FFFFFF' },
    });
  });

  it('uses the dark raised surface and accepts explicit detents', () => {
    const options = sheetOptions(themeFor('dark'), [0.5, 1]);
    expect(options.contentStyle).toEqual({ backgroundColor: '#24221F' });
    expect(options.sheetAllowedDetents).toEqual([0.5, 1]);
  });
});
