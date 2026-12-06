import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- CommonJS config plugin
const { copyTabIcons } = require('./with-tab-icons') as {
  copyTabIcons: (projectRoot: string, platformProjectRoot: string) => string[];
};

const ROOT = path.resolve(__dirname, '..');

describe('with-tab-icons config plugin', () => {
  it('copies the generated drawables into res/drawable of the Android project', () => {
    const android = mkdtempSync(path.join(tmpdir(), 'trabit-prebuild-'));
    try {
      expect(copyTabIcons(ROOT, android)).toEqual(['tab_home.xml']);
      const copied = readFileSync(path.join(android, 'app', 'src', 'main', 'res', 'drawable', 'tab_home.xml'));
      expect(copied.equals(readFileSync(path.join(ROOT, 'assets', 'tab-icons', 'android', 'tab_home.xml')))).toBe(true);
    } finally {
      rmSync(android, { recursive: true, force: true });
    }
  });
});
