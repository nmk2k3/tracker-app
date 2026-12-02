// Coverage gate: >= 80 % lines overall, >= 90 % lines for the two domain folders.
// A per-path threshold is added only once that folder holds a source file, because
// Jest errors on a threshold path that matches no files (empty scaffold).
const fs = require('node:fs');
const path = require('node:path');

const DOMAIN_DIRS = ['src/core/domain', 'src/trackers/finance/domain'];
const SOURCE_FILE = /\.(ts|tsx)$/;
const NOT_SOURCE = /\.(test|spec)\.(ts|tsx)$|\.d\.ts$/;

function hasSourceFile(dir) {
  if (!fs.existsSync(dir)) return false;
  return fs.readdirSync(dir, { withFileTypes: true }).some((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return hasSourceFile(full);
    return SOURCE_FILE.test(entry.name) && !NOT_SOURCE.test(entry.name);
  });
}

// jest-expo's transformIgnorePatterns, extended (not replaced) with packages that ship
// ESM only: uuid 14 has no CommonJS build.
const ESM_PACKAGES = ['uuid'];
function transformIgnorePatterns() {
  const [first, ...rest] = require('jest-expo/jest-preset').transformIgnorePatterns;
  const allowList = first.replace('/node_modules/(?!(', `/node_modules/(?!(${ESM_PACKAGES.map((name) => `${name}/`).join('|')}|`);
  if (allowList === first) throw new Error('jest.config.js: unexpected jest-expo transformIgnorePatterns');
  return [allowList, ...rest];
}

function createJestConfig(rootDir = __dirname) {
  const coverageThreshold = { global: { lines: 80 } };
  for (const dir of DOMAIN_DIRS) {
    const absolute = path.join(rootDir, dir);
    // Absolute keys: Jest resolves relative threshold paths against the process cwd, not rootDir.
    if (hasSourceFile(absolute)) coverageThreshold[`${absolute}${path.sep}`] = { lines: 90 };
  }

  return {
    preset: 'jest-expo',
    rootDir,
    collectCoverage: true,
    collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.{test,spec}.{ts,tsx}', '!src/**/*.d.ts'],
    coverageThreshold,
    transformIgnorePatterns: transformIgnorePatterns(),
    testPathIgnorePatterns: ['/node_modules/', '<rootDir>/tools/gate-fixtures/'],
    modulePathIgnorePatterns: ['<rootDir>/tools/gate-fixtures/'],
  };
}

// Jest calls the exported function with no arguments; the gate fixture calls it with its own root.
module.exports = createJestConfig;
