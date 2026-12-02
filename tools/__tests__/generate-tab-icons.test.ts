import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { ROOT, runTool } from '../test-utils/run-tool';

const COMMITTED = path.join(ROOT, 'assets', 'tab-icons');

function withCopy(fn: (dir: string) => void) {
  const dir = mkdtempSync(path.join(tmpdir(), 'trabit-icons-'));
  try {
    cpSync(COMMITTED, dir, { recursive: true });
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('generate-tab-icons', () => {
  it('the committed tab icons match the generator', () => {
    const result = runTool('generate-tab-icons.mjs', ['--check']);
    expect(result.output).toContain('match the generator');
    expect(result.status).toBe(0);
  });

  it('writes an Android vector drawable and iOS PNGs at 1x, 2x and 3x', () => {
    withCopy((dir) => {
      const out = path.join(dir, 'fresh');
      expect(runTool('generate-tab-icons.mjs', ['--out', out]).status).toBe(0);
      expect(readdirSync(path.join(out, 'android'))).toEqual(['tab_home.xml']);
      expect(readdirSync(path.join(out, 'ios')).sort()).toEqual(['tab-home.png', 'tab-home@2x.png', 'tab-home@3x.png']);
      const xml = readFileSync(path.join(out, 'android', 'tab_home.xml'), 'utf8');
      expect(xml).toMatch(/<vector [^>]*android:width="24dp"/);
      expect(xml).toContain('android:pathData="M219.31,108.68');
      // PNG width is in the IHDR chunk: 24pt at 3x is 72px.
      expect(readFileSync(path.join(out, 'ios', 'tab-home@3x.png')).readUInt32BE(16)).toBe(72);
    });
  });

  it('is deterministic: a second run over the same output is byte-identical', () => {
    withCopy((dir) => {
      expect(runTool('generate-tab-icons.mjs', ['--out', dir]).status).toBe(0);
      expect(runTool('generate-tab-icons.mjs', ['--check', dir]).status).toBe(0);
    });
  });

  it('fails on a hand-edited icon', () => {
    withCopy((dir) => {
      const file = path.join(dir, 'ios', 'tab-home@2x.png');
      const bytes = readFileSync(file);
      bytes[bytes.length - 20] ^= 0xff;
      writeFileSync(file, bytes);
      const result = runTool('generate-tab-icons.mjs', ['--check', dir]);
      expect(result.status).toBe(1);
      expect(result.output).toContain('differs: ios/tab-home@2x.png');
    });
  });

  it('fails on missing and unexpected files', () => {
    withCopy((dir) => {
      rmSync(path.join(dir, 'ios', 'tab-home.png'));
      writeFileSync(path.join(dir, 'android', 'tab_extra.xml'), '<vector />');
      const result = runTool('generate-tab-icons.mjs', ['--check', dir]);
      expect(result.status).toBe(1);
      expect(result.output).toContain('missing: ios/tab-home.png');
      expect(result.output).toContain('unexpected: android/tab_extra.xml');
    });
  });

  it('refuses an output dir holding anything but android/ and ios/, and deletes nothing', () => {
    withCopy((dir) => {
      const keep = path.join(dir, 'package.json');
      writeFileSync(keep, '{}');
      const result = runTool('generate-tab-icons.mjs', ['--out', dir]);
      expect(result.status).toBe(1);
      expect(result.output).toContain('refusing to write there');
      expect(existsSync(keep)).toBe(true);
      expect(existsSync(path.join(dir, 'android', 'tab_home.xml'))).toBe(true);
    });
  });

  it('generates every icon the tabs layout references', () => {
    const layout = readFileSync(path.join(ROOT, 'app', '(tabs)', '_layout.tsx'), 'utf8');
    const drawables = [...layout.matchAll(/drawable="([^"]+)"/g)].map((m) => m[1]);
    const pngs = [...layout.matchAll(/require\('([^']+\.png)'\)/g)].map((m) => m[1]);
    expect(drawables.length).toBeGreaterThan(0);
    expect(pngs.length).toBe(drawables.length);
    withCopy((dir) => {
      const out = path.join(dir, 'fresh');
      expect(runTool('generate-tab-icons.mjs', ['--out', out]).status).toBe(0);
      for (const name of drawables) expect(existsSync(path.join(out, 'android', `${name}.xml`))).toBe(true);
      for (const png of pngs) {
        const committed = path.resolve(ROOT, 'app', '(tabs)', png);
        expect(path.dirname(committed)).toBe(path.join(COMMITTED, 'ios'));
        const base = path.basename(committed, '.png');
        for (const suffix of ['', '@2x', '@3x']) {
          expect(existsSync(path.join(out, 'ios', `${base}${suffix}.png`))).toBe(true);
        }
      }
    });
  });

  it('fails on an unknown argument', () => {
    expect(runTool('generate-tab-icons.mjs', ['--nope']).status).toBe(1);
    expect(existsSync(COMMITTED)).toBe(true);
  });
});
