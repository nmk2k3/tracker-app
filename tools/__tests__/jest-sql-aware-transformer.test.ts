/// <reference types="node" />
// The Jest transformer's cache key follows the contents of inlined `.sql` imports, so a
// migration regenerated under the same name is never served stale from the cache.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- CommonJS config and transformer
const createJestConfig = require('../../jest.config.js');
// eslint-disable-next-line @typescript-eslint/no-require-imports -- CommonJS config and transformer
const { createTransformer } = require('../jest-sql-aware-transformer.js');

const [transformerPath, options] = createJestConfig().transform['\\.[jt]sx?$'];

describe('jest-sql-aware-transformer', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'trabit-sql-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const transformer = createTransformer(options);
  const opts = () => ({
    config: { rootDir: dir, cwd: dir },
    configString: '{}',
    instrument: false,
    transformerConfig: options,
    cacheFS: new Map(),
  });

  it('is wired into jest.config.js for JS/TS files', () => {
    expect(transformerPath).toBe(path.resolve(__dirname, '../jest-sql-aware-transformer.js'));
    expect(options.babelJest).toMatch(/babel-jest/);
  });

  it('changes the cache key when an imported .sql file changes, and only then', () => {
    const sqlFile = path.join(dir, '0001_x.sql');
    const source = "import m0001 from './0001_x.sql';\nexport default { m0001 };\n";
    const sourcePath = path.join(dir, 'migrations.js');
    writeFileSync(sourcePath, source);
    writeFileSync(sqlFile, 'CREATE TABLE a (id text);');
    const first = transformer.getCacheKey(source, sourcePath, opts());
    expect(transformer.getCacheKey(source, sourcePath, opts())).toBe(first);
    writeFileSync(sqlFile, 'CREATE TABLE b (id text);');
    expect(transformer.getCacheKey(source, sourcePath, opts())).not.toBe(first);
  });

  it('leaves the key of a file without .sql imports to babel-jest', async () => {
    const source = 'export const a = 1;\n';
    const sourcePath = path.join(dir, 'plain.js');
    writeFileSync(sourcePath, source);
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- the delegate, by its resolved path
    const babelJest = require(options.babelJest);
    const base = (babelJest.default ?? babelJest).createTransformer(options.babelOptions);
    expect(transformer.getCacheKey(source, sourcePath, opts())).toBe(base.getCacheKey(source, sourcePath, opts()));
    expect(await transformer.getCacheKeyAsync(source, sourcePath, opts())).toBe(
      await base.getCacheKeyAsync(source, sourcePath, opts()),
    );
  });
});
