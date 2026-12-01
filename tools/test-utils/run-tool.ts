/// <reference types="node" />
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const ROOT = path.resolve(__dirname, '..', '..');

export function runTool(script: string, args: string[]) {
  const result = spawnSync(process.execPath, [path.join(ROOT, 'tools', script), ...args], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

export function withTempDir(fn: (write: (name: string, data: unknown) => string) => void) {
  const dir = mkdtempSync(path.join(tmpdir(), 'trabit-tools-'));
  try {
    fn((name, data) => {
      const file = path.join(dir, name);
      writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
      return file;
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
