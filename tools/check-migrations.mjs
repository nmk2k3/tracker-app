#!/usr/bin/env node
// Migration gate (AD-19): `drizzle-kit check` on the migrations folder (snapshot collisions
// from parallel branches, malformed snapshots), made strict: its journal-order warning
// fails the gate too, since the migrator silently skips an entry whose `when` does not
// increase. Also checks that every journal entry has its .sql file and, when present,
// that drizzle/migrations.js (the Expo bundle entry) imports it.
//
// Usage: node tools/check-migrations.mjs [--out <folder relative to the repo root>]
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(ROOT, 'package.json'));
// bin.cjs is not in drizzle-kit's `exports`, so locate it next to the package entry.
const DRIZZLE_KIT_BIN = path.join(path.dirname(require.resolve('drizzle-kit')), 'bin.cjs');

function parseArgs(argv) {
  if (argv.length === 0) return { out: 'drizzle' };
  if (argv.length === 2 && argv[0] === '--out') return { out: argv[1] };
  throw new Error('usage: check-migrations.mjs [--out <folder>]');
}

function journalProblems(outDir) {
  const journalPath = path.join(outDir, 'meta', '_journal.json');
  if (!existsSync(journalPath)) return [`missing ${path.relative(ROOT, journalPath)}`];
  const journal = JSON.parse(readFileSync(journalPath, 'utf8'));
  const bundlePath = path.join(outDir, 'migrations.js');
  const bundle = existsSync(bundlePath) ? readFileSync(bundlePath, 'utf8') : null;
  const problems = [];
  for (const { tag } of journal.entries) {
    if (!existsSync(path.join(outDir, `${tag}.sql`))) problems.push(`journal entry ${tag} has no ${tag}.sql`);
    if (bundle !== null && !bundle.includes(`'./${tag}.sql'`))
      problems.push(`migrations.js does not import ${tag}.sql`);
  }
  return problems;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`check:migrations: ${error.message}`);
    return 1;
  }
  // drizzle-kit resolves --out relative to its cwd, so run it from the repo root.
  const out = path.relative(ROOT, path.resolve(ROOT, args.out));
  const result = spawnSync(process.execPath, [DRIZZLE_KIT_BIN, 'check', '--dialect', 'sqlite', '--out', out], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
  const problems = [];
  if (result.status !== 0) problems.push(`drizzle-kit check exited ${result.status}`);
  if (/^Warning:/m.test(output)) problems.push('drizzle-kit check reported a journal warning');
  problems.push(...journalProblems(path.join(ROOT, out)));

  if (output) console.log(output);
  if (problems.length === 0) {
    console.log(`check:migrations: ${out} OK.`);
    return 0;
  }
  console.error(`check:migrations: ${out} is not valid.`);
  for (const problem of problems) console.error(`  - ${problem}`);
  return 1;
}

process.exitCode = main();
