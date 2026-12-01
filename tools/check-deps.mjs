#!/usr/bin/env node
// Dependency gate (AD-11, AD-13): every runtime (and optional) dependency must be on
// deps-allowlist.json, and no dependency of any kind may be on the explicit banned list.
//
// Usage: node tools/check-deps.mjs [--package <package.json>] [--allowlist <deps-allowlist.json>]
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Banned regardless of the allowlist. `*` matches any run of characters.
const BANNED = [
  // No OTA path (AD-11).
  'expo-updates',
  // No app lock or secure-window flag (AD-13).
  'expo-local-authentication',
  'expo-screen-capture',
  // No web target.
  'react-native-web',
  'react-dom',
  // No analytics, telemetry or crash SDKs (AD-11).
  '@sentry/*',
  'sentry-expo',
  '@bugsnag/*',
  '@react-native-firebase/*',
  'firebase',
  '@amplitude/*',
  'mixpanel*',
  '@segment/*',
  'posthog*',
  '@datadog/*',
  'appcenter*',
  'expo-insights',
  'expo-analytics*',
  'expo-firebase-*',
  'expo-tracking-transparency',
  'react-native-device-info',
];

const toRegex = (pattern) =>
  new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\/]/g, '\\$&').replace(/\*/g, '.*')}$`);

function isBanned(name) {
  return BANNED.some((pattern) => toRegex(pattern).test(name));
}

function allowedNames(allowlist) {
  return new Set(
    Object.entries(allowlist)
      .filter(([key, value]) => !key.startsWith('$') && Array.isArray(value))
      .flatMap(([, value]) => value),
  );
}

// Banned names are checked in every install-time field (autolinking ships any installed
// native module); the allowlist applies to the fields that ship at runtime.
const BANNED_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies'];
const ALLOWLIST_FIELDS = ['dependencies', 'optionalDependencies'];

const namesIn = (pkg, fields) => [...new Set(fields.flatMap((field) => Object.keys(pkg[field] ?? {})))].sort();

function checkDeps(pkg, allowlist) {
  const allowed = allowedNames(allowlist);
  return {
    banned: namesIn(pkg, BANNED_FIELDS).filter(isBanned),
    notAllowed: namesIn(pkg, ALLOWLIST_FIELDS).filter((name) => !isBanned(name) && !allowed.has(name)),
  };
}

function parseArgs(argv) {
  const args = { package: 'package.json', allowlist: 'deps-allowlist.json' };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === '--package' || flag === '--allowlist') {
      const value = argv[i + 1];
      if (!value) throw new Error(`${flag} needs a path`);
      args[flag.slice(2)] = value;
      i += 1;
    } else {
      throw new Error(`unknown argument: ${flag}`);
    }
  }
  return args;
}

function readJson(file) {
  return JSON.parse(readFileSync(path.resolve(file), 'utf8'));
}

function main() {
  let args;
  let pkg;
  let allowlist;
  try {
    args = parseArgs(process.argv.slice(2));
    pkg = readJson(args.package);
    allowlist = readJson(args.allowlist);
  } catch (error) {
    console.error(`check:deps: ${error.message}`);
    return 1;
  }

  const { banned, notAllowed } = checkDeps(pkg, allowlist);
  if (banned.length === 0 && notAllowed.length === 0) {
    console.log(`check:deps: ${namesIn(pkg, ALLOWLIST_FIELDS).length} runtime dependencies OK (${args.package}).`);
    return 0;
  }
  console.error(`check:deps: ${args.package} has disallowed dependencies.`);
  for (const name of banned) console.error(`  banned: ${name}`);
  for (const name of notAllowed) console.error(`  not on ${args.allowlist}: ${name}`);
  return 1;
}

process.exitCode = main();
