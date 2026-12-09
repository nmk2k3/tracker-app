// Jest transformer for JS/TS: jest-expo's babel-jest, plus `.sql` contents in the cache key.
// babel-plugin-inline-import inlines `.sql` imports (drizzle/migrations.js), but Jest's
// cache key covers only the importing file, so a migration regenerated under the same
// name would be served stale from the warm cache. Hashing each imported `.sql` file's
// contents into the key fixes that.
const { createHash } = require('node:crypto');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');

const SQL_IMPORT = /\bfrom\s+['"](\.{1,2}\/[^'"]+\.sql)['"]/g;

/** A digest of the contents of every relative `.sql` file `sourceText` imports. */
function sqlDigest(sourceText, sourcePath) {
  const hash = createHash('sha256');
  for (const [, specifier] of sourceText.matchAll(SQL_IMPORT)) {
    const file = path.resolve(path.dirname(sourcePath), specifier);
    hash.update(file);
    hash.update(existsSync(file) ? readFileSync(file) : 'missing');
  }
  return hash.digest('hex');
}

function withSql(key, sourceText, sourcePath) {
  if (!SQL_IMPORT.test(sourceText)) return key;
  SQL_IMPORT.lastIndex = 0;
  return createHash('sha256').update(key).update(sqlDigest(sourceText, sourcePath)).digest('hex');
}

/** `options`: `{ babelJest: <path to babel-jest>, babelOptions: <its options> }`. */
function createTransformer({ babelJest, babelOptions } = {}) {
  const loaded = require(babelJest ?? 'babel-jest');
  const base = (loaded.default ?? loaded).createTransformer(babelOptions);
  return {
    ...base,
    getCacheKey: (sourceText, sourcePath, options) =>
      withSql(base.getCacheKey(sourceText, sourcePath, options), sourceText, sourcePath),
    getCacheKeyAsync: async (sourceText, sourcePath, options) =>
      withSql(await base.getCacheKeyAsync(sourceText, sourcePath, options), sourceText, sourcePath),
  };
}

module.exports = { createTransformer, sqlDigest };
