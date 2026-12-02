// AD-14: Inter is embedded at build time through the expo-font config plugin (object
// form on Android so the family is `Inter`), and the app follows the OS scheme.
import { existsSync } from 'node:fs';
import path from 'node:path';

import appJson from '../../../app.json';

const ROOT = path.resolve(__dirname, '../../..');
const INTER = {
  400: './node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf',
  500: './node_modules/@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf',
  600: './node_modules/@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf',
};

type FontPlugin = [
  'expo-font',
  {
    ios: { fonts: string[] };
    android: { fonts: { fontFamily: string; fontDefinitions: { path: string; weight: number }[] }[] };
  },
];

const fontPlugin = () =>
  appJson.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-font') as unknown as FontPlugin;

describe('app.json', () => {
  it('follows the OS color scheme', () => {
    expect(appJson.expo.userInterfaceStyle).toBe('automatic');
  });

  it('embeds the three Inter files on iOS', () => {
    expect(fontPlugin()[1].ios.fonts).toEqual(Object.values(INTER));
  });

  it('embeds Inter 400/500/600 as one `Inter` family on Android', () => {
    const [family, ...others] = fontPlugin()[1].android.fonts;
    expect(others).toEqual([]);
    expect(family.fontFamily).toBe('Inter');
    expect(family.fontDefinitions).toEqual(
      Object.entries(INTER).map(([weight, file]) => ({ path: file, weight: Number(weight) })),
    );
  });

  it('lists only font files that exist', () => {
    const { ios, android } = fontPlugin()[1];
    const files = [...ios.fonts, ...android.fonts.flatMap((f) => f.fontDefinitions.map((d) => d.path))];
    for (const file of files) expect(existsSync(path.join(ROOT, file))).toBe(true);
  });
});
