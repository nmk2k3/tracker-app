#!/usr/bin/env node
// Gate self-test (TEA P0-015, P1-003): run every CI gate against its committed
// known-bad fixture under tools/gate-fixtures/ and fail unless every gate fails.
// Nothing is copied into src/: lint fixtures are linted in memory as if they
// lived at the path named in their `// @lint-as:` header.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURES = path.join(ROOT, 'tools', 'gate-fixtures');
const require = createRequire(path.join(ROOT, 'package.json'));

function run(bin, args) {
  const result = spawnSync(process.execPath, [bin, ...args], { cwd: ROOT, encoding: 'utf8' });
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

// A gate "fails as expected" when it exits non-zero and its output shows the reason.
function expectFailure(name, result, patterns) {
  const problems = [];
  if (result.status === 0) problems.push('exited 0 on its known-bad fixture');
  for (const pattern of patterns) {
    if (!pattern.test(result.output)) problems.push(`output does not match ${pattern}`);
  }
  return { name, problems, output: result.output };
}

function checkTypecheck() {
  const tsc = require.resolve('typescript/bin/tsc');
  const result = run(tsc, ['--noEmit', '-p', path.join(FIXTURES, 'typecheck', 'tsconfig.json')]);
  return [expectFailure('typecheck', result, [/bad\.ts.*error TS2322/])];
}

function checkCoverage() {
  const jest = require.resolve('jest/bin/jest');
  const runFixture = (dir) =>
    run(jest, ['--config', path.join(FIXTURES, dir, 'jest.config.js'), '--ci', '--coverageReporters=text']);
  return [
    expectFailure('test (coverage, domain 90 %)', runFixture('coverage'), [
      /does not meet ".*src\/core\/domain\/" threshold \(90%\)/,
      /does not meet ".*src\/trackers\/finance\/domain\/" threshold \(90%\)/,
    ]),
    expectFailure('test (coverage, global 80 %)', runFixture('coverage-global'), [
      /does not meet "global" threshold \(80%\)/,
    ]),
  ];
}

function checkDeps() {
  const result = run(path.join(ROOT, 'tools', 'check-deps.mjs'), [
    '--package',
    path.join(FIXTURES, 'deps', 'package.json'),
  ]);
  return [expectFailure('check:deps', result, [/banned: expo-updates/, /not on .*: left-pad/])];
}

function checkLocales() {
  const result = run(path.join(ROOT, 'tools', 'check-locales.mjs'), [
    path.join(FIXTURES, 'locales', 'vi.json'),
    path.join(FIXTURES, 'locales', 'en.json'),
  ]);
  return [
    expectFailure('check:locales', result, [
      /missing in .*en\.json:\s*\n\s*- core\.nav\.settings/,
      /missing in .*vi\.json:\s*\n\s*- core\.cancel/,
    ]),
  ];
}

function checkMigrations() {
  const runFixture = (dir) =>
    run(path.join(ROOT, 'tools', 'check-migrations.mjs'), [
      '--out',
      path.relative(ROOT, path.join(FIXTURES, 'migrations', dir)),
    ]);
  return [
    expectFailure('check:migrations (snapshot collision)', runFixture('collision'), [
      /0001_snapshot\.json, .*0002_snapshot\.json\] are pointing to a parent snapshot/,
      /drizzle-kit check exited 1/,
    ]),
    expectFailure('check:migrations (journal out of order)', runFixture('out-of-order'), [
      /0001_late .* its timestamp is not greater/,
      /reported a journal warning/,
    ]),
  ];
}

// A committed tab icon edited by hand: the generator's output no longer matches it.
function checkIcons() {
  const result = run(path.join(ROOT, 'tools', 'generate-tab-icons.mjs'), ['--check', path.join(FIXTURES, 'icons')]);
  return [expectFailure('check:icons', result, [/differs: android\/tab_home\.xml/])];
}

// A file that breaks the repo's Prettier style: format:check must flag it. The fixture
// folder is in .prettierignore, so an empty --ignore-path lets Prettier see it.
function checkFormat() {
  const prettier = require.resolve('prettier/bin/prettier.cjs');
  // --no-color: CI forces colour, which would wrap "warn" in escape codes and break the match.
  const result = run(prettier, ['--check', '--no-color', '--ignore-path=', path.join(FIXTURES, 'format', 'bad.ts')]);
  return [expectFailure('format:check', result, [/\[warn\] .*bad\.ts/])];
}

function parseHeader(source, file) {
  const lintAs = source.match(/^\/\/ @lint-as: (\S+)$/m)?.[1];
  const expect = source.match(/^\/\/ @expect: (\S+)(?: x(\d+))?$/m);
  if (!lintAs || !expect) throw new Error(`${file}: missing // @lint-as: or // @expect: header`);
  return { lintAs, rule: expect[1], count: expect[2] ? Number(expect[2]) : 1 };
}

async function checkLint() {
  const { ESLint } = require('eslint');
  const eslint = new ESLint({ cwd: ROOT, ignore: false });
  const dir = path.join(FIXTURES, 'lint');
  const results = [];

  for (const file of readdirSync(dir).sort()) {
    const source = readFileSync(path.join(dir, file), 'utf8');
    const { lintAs, rule, count } = parseHeader(source, file);
    const [report] = await eslint.lintText(source, { filePath: path.join(ROOT, lintAs) });
    const errors = report.messages.filter((m) => m.severity === 2);
    const summary = errors.map((m) => `  ${m.line}:${m.column} ${m.ruleId}: ${m.message}`).join('\n');
    const name = `lint ${file} (as ${lintAs})`;
    const problems = [];

    if (rule === 'clean') {
      if (errors.length > 0) problems.push('expected no lint errors in an allowed location');
    } else {
      const hits = errors.filter((m) => m.ruleId === rule).length;
      if (hits < count) problems.push(`expected ${count} ${rule} error(s), got ${hits}`);
    }
    results.push({ name, problems, output: summary });
  }
  return results;
}

async function main() {
  const results = [
    ...checkTypecheck(),
    ...(await checkLint()),
    ...checkCoverage(),
    ...checkDeps(),
    ...checkLocales(),
    ...checkMigrations(),
    ...checkIcons(),
    ...checkFormat(),
  ];

  let failed = 0;
  for (const { name, problems, output } of results) {
    if (problems.length === 0) {
      console.log(`ok    ${name}`);
      continue;
    }
    failed += 1;
    console.error(`FAIL  ${name}`);
    for (const problem of problems) console.error(`      - ${problem}`);
    if (output.trim()) console.error(output.trim().replace(/^/gm, '      | '));
  }

  if (failed > 0) {
    console.error(`check:gates: ${failed} of ${results.length} gate checks did not behave as expected.`);
    return 1;
  }
  console.log(`check:gates: all ${results.length} gate checks behaved as expected.`);
  return 0;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    console.error(`check:gates: ${error.stack ?? error}`);
    process.exitCode = 1;
  },
);
