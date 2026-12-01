#!/usr/bin/env node
// Locale parity gate (AD-12): two locale files must have identical key sets,
// compared deeply (nested objects flatten to dotted paths).
//
// Usage: node tools/check-locales.mjs [<vi.json> <en.json>]
import { readFileSync } from 'node:fs';
import path from 'node:path';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

// Leaf paths of a JSON object. An empty nested object becomes the leaf `<path>{}`, so
// `{"a": {}}`, `{"a": "x"}` and `{}` all have different key sets.
function flattenKeys(value, prefix = '') {
  if (!isObject(value)) return [prefix];
  const entries = Object.entries(value);
  if (entries.length === 0) return prefix ? [`${prefix}{}`] : [];
  return entries.flatMap(([key, child]) => flattenKeys(child, prefix ? `${prefix}.${key}` : key));
}

function diffKeys(a, b) {
  const keysA = new Set(flattenKeys(a));
  const keysB = new Set(flattenKeys(b));
  return {
    missingInB: [...keysA].filter((key) => !keysB.has(key)).sort(),
    missingInA: [...keysB].filter((key) => !keysA.has(key)).sort(),
  };
}

function readLocale(file) {
  const parsed = JSON.parse(readFileSync(path.resolve(file), 'utf8'));
  if (!isObject(parsed)) throw new Error(`${file} must contain a JSON object`);
  return parsed;
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.length !== 0 && argv.length !== 2) {
    console.error('check:locales: usage: check-locales.mjs [<a.json> <b.json>]');
    return 1;
  }
  const [fileA, fileB] = argv.length === 2 ? argv : ['locales/vi.json', 'locales/en.json'];

  let a;
  let b;
  try {
    a = readLocale(fileA);
    b = readLocale(fileB);
  } catch (error) {
    console.error(`check:locales: ${error.message}`);
    return 1;
  }

  const { missingInA, missingInB } = diffKeys(a, b);
  if (missingInA.length === 0 && missingInB.length === 0) {
    console.log(`check:locales: ${fileA} and ${fileB} have identical key sets.`);
    return 0;
  }
  console.error('check:locales: locale key sets differ.');
  if (missingInB.length > 0) {
    console.error(`  missing in ${fileB}:`);
    for (const key of missingInB) console.error(`    - ${key}`);
  }
  if (missingInA.length > 0) {
    console.error(`  missing in ${fileA}:`);
    for (const key of missingInA) console.error(`    - ${key}`);
  }
  return 1;
}

process.exitCode = main();
