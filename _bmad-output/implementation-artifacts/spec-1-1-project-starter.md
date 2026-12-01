---
title: 'Story 1.1: Project starter and CI quality gates'
type: 'chore'
created: '2026-12-01'
status: 'done'
baseline_commit: '2312bcd1abe0ad3f417adfdb8c0a7e09a4893187'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The repository has no code. Every later story needs the agreed Expo SDK 58 stack, the spine's folder structure, and CI gates that keep boundaries, dependencies and translations from drifting before any feature code exists.

**Approach:** Scaffold an Expo SDK 58 managed app with expo-router, pinned to the spine Stack table, at the repo root. Create the AD-2 tree with empty layer folders. Add the ESLint boundary rules, the deps-allowlist check, the vi/en parity check, the jest-expo coverage gate and a CI pipeline. Prove that each gate fails on a committed known-bad fixture.

## Boundaries & Constraints

**Always:**
- Versions pinned exactly as in the spine Stack table: expo 58.1.0, react-native 0.88.1, react 19.3.0, expo-router 58.0.33, TypeScript ~6.0.3, jest-expo 58.0.16. Install native modules with `npx expo install`. Use npm with a committed `package-lock.json` and Node ≥ 22.
- `react-native-get-random-values` is the first import of the app entry.
- `deps-allowlist.json` lists the spine Stack packages plus the peers `npx expo install expo-router` requires, and `expo-dev-client` (needed by the `development` profile). It contains no web packages.
- Gates run as npm scripts so CI and local runs are identical: `typecheck`, `lint`, `test`, `check:deps`, `check:locales`, `check:gates`.
- Coverage thresholds: ≥ 90 % lines for `src/core/domain/**` and `src/trackers/finance/domain/**`, ≥ 80 % overall. A per-path threshold applies only once that path holds source files, so the empty scaffold does not fail.
- **Decision (2026-12-01):** CI is GitHub Actions, in `.github/workflows/ci.yml`.
- **Decision (2026-12-01):** the Android package and iOS bundle id are both `app.trabit`. Display name "Trabit"; slug and scheme `trabit`.
- **Decision (2026-12-01):** keep the full spec (~1,600–1,950 tokens) rather than splitting scaffold and gates.

**Never:**
- Commit `ios/` or `android/`, or run `expo prebuild`.
- Install anything outside the allowlist: no `expo-updates`, no analytics, telemetry or crash SDK, no `expo-local-authentication`, no `expo-screen-capture`, no `react-native-web`/`react-dom`.
- Add feature code, a database, i18n runtime or theming (Stories 1.2 and 1.3). Run `eas init`, log in to Expo or set up a remote.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Clean tree | Fresh clone, `npm ci` | All six gate scripts exit 0 | N/A |
| Boundary breach | `fetch` in `src/trackers/**`; React import in any `domain/`; `trackers/finance` importing `survey`; `core` importing a module; `phosphor-react-native` root import | `lint` fails with the matching rule | Fixture proves it (`check:gates`) |
| Banned dependency | A package missing from the allowlist, or a banned one, in `dependencies` | `check:deps` exits 1 and names it | Fixture proves it |
| Locale drift | A key in `vi.json` but not `en.json` (or vice versa, nested) | `check:locales` exits 1 and lists the missing keys per file | Fixture proves it |
| Fetch in allowed place | `fetch` in `src/platform/net/**` or `src/survey/**` | Lint passes | N/A |

</frozen-after-approval>

## Code Map

- Repo root is empty apart from `_bmad*`, `.claude/`, `a.md` and `.gitignore` (which already ignores `/ios/`, `/android/`, `node_modules/`, `.expo/`, `coverage/`). Do not touch the `_bmad*` folders.
- `expo-template-blank-typescript@sdk-58` (58.0.36): expo ~58.1.0, react 19.3.0, RN 0.88.1, expo-status-bar, TS ~6.0.3, entry `index.ts`. Use it in preference to `expo-template-default`, which adds web, reanimated and UI extras outside the spine.
- `eslint-config-expo` 58.x bundles `eslint-plugin-import` ^2.30, whose peer range stops at ESLint 9, so pin `eslint@^9`. Use flat config.

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `app.json`, `tsconfig.json`, `index.ts` -- scaffold from the blank-typescript template; add expo-router (`main: "expo-router/entry"`), set strict TS with `@/*` → `src/*`, identifiers `app.trabit`, portrait orientation and `android.allowBackup: false` -- stack baseline (AD-1, AD-20 config only)
- [x] `app/_layout.tsx`, `app/index.tsx` -- minimal router root (Stack and a placeholder Home), with `react-native-get-random-values` imported first in `_layout.tsx` -- entry rule (AD-8)
- [x] `src/{core/{domain,app,infra},trackers/finance/{domain,app,infra,ui},survey/{domain,app,ui},platform/{db,net,i18n,format},ui}/.gitkeep`, `locales/{vi,en}.json` (`{}`) -- AD-2 tree
- [x] `eas.json` -- `development` (developmentClient, internal), `preview` (internal), `production` (autoIncrement) -- AC 1
- [x] `eslint.config.js` -- expo flat config plus `import/no-restricted-paths` zones for the AD-2 matrix, `no-restricted-globals`/`no-restricted-syntax` for `fetch` and `XMLHttpRequest` outside `src/platform/net` and `src/survey`, `no-restricted-imports` for `react`, `react-native`, `expo*` and `drizzle*` in `**/domain/**` and for the bare `phosphor-react-native`; ignore `tools/gate-fixtures/**` -- boundary gate
- [x] `deps-allowlist.json`, `tools/check-deps.mjs` -- compare `dependencies` with the allowlist and the explicit banned list; exit 1 with names -- dependency gate
- [x] `tools/check-locales.mjs` -- deep key-set diff between two JSON files (defaults `locales/vi.json`, `locales/en.json`) -- parity gate
- [x] `jest.config.js` -- `jest-expo` preset, coverage over `src/**`, thresholds computed from the existing domain folders -- coverage gate
- [x] `tools/gate-fixtures/**`, `tools/check-gates.mjs` -- one known-bad fixture per gate; the script runs each gate against its fixture and fails unless every gate fails -- TEA P0-015, P1-003
- [x] `tools/*.test.mjs` or `tools/__tests__/*` -- unit tests for `check-deps` and `check-locales` covering the matrix rows -- I/O matrix
- [x] `.github/workflows/ci.yml` -- on push and PR: `npm ci` then the six scripts on Node 22 -- AC 4

**Acceptance Criteria:**
- Given the repo after this story, when `git ls-files` runs, then no path starts with `ios/` or `android/`, and `package.json` pins the Stack versions above.
- Given `npx expo-doctor`, when it runs, then it reports no version mismatches for SDK 58.
- Given the CI workflow, when a PR runs, then a failure of any one gate fails the job.

## Design Notes

Coverage thresholds are built in `jest.config.js`: a `fs.existsSync` + glob check adds `'./src/core/domain/'` (and the finance equivalent) to `coverageThreshold` only when it contains a `.ts` file. Jest errors on threshold paths with no matching files.

`check:gates` copies nothing into `src/`. It calls ESLint's Node API with `ignore: false` and an override file path, so each fixture is linted as if it were at its target path (for example `src/trackers/finance/domain/bad.ts`).

## Verification

**Commands:**
- `npm ci && npm run typecheck && npm run lint && npm test -- --coverage && npm run check:deps && npm run check:locales && npm run check:gates` -- expected: all exit 0
- `npx expo-doctor` -- expected: no SDK mismatch errors
- `npx expo export --platform android --output-dir /tmp/trabit-export` -- expected: bundle builds (no device needed)

## Implementation Notes

- **Entry:** `main` is `expo-router/entry`, so the template's `index.ts`/`App.tsx` were dropped; `app/_layout.tsx` imports `react-native-get-random-values` first. `expo-status-bar` (template-only, not on the allowlist) was removed.
- **react-dom override:** expo-router's `@radix-ui/*` deps pull `react-dom` as a transitive peer; its latest (19.3.1) needs react ^19.3.1 and breaks `npm install` against react 19.3.0. `package.json` `overrides` pins it to 19.3.0. It is not a direct dependency (check:deps still bans it there).
- **Pins:** expo 58.1.0, react 19.3.0, react-native 0.88.1, expo-router 58.0.33, jest-expo 58.0.16, react-native-get-random-values 2.1.0 exact; typescript ~6.0.3; other Expo-managed packages keep the `~` ranges `npx expo install` chose. `@expo/log-box` (a required expo-router peer) is satisfied by `expo` itself and is allowlisted but not a direct dependency.
- **TS 6:** `types` defaults to `[]`, so `tsconfig.json` sets `"types": ["jest"]`; tool tests add `/// <reference types="node" />`.
- **Coverage:** `jest.config.js` exports a factory (Jest calls it with no args; the gate fixture calls it with its own root). `collectCoverage: true`, so `npm test` always enforces thresholds. Per-path keys are absolute because Jest resolved `./src/...` keys against cwd, not `rootDir` (found by check:gates).
- **.gitignore:** `coverage/` anchored to `/coverage/` so the coverage gate fixture under `tools/gate-fixtures/coverage/` is committable; added Expo-generated `expo-env.d.ts`, `.kotlin/`, `.metro-health-check*`.
- **Boundary fixtures** import scaffold `.gitkeep` files so the import resolves and `import/no-restricted-paths` (not `import/no-unresolved`) fires. If a later story deletes those `.gitkeep`s, check:gates fails loudly and the fixture import should be repointed at a real file. Unresolvable imports are already errors via `import/no-unresolved`.
- **Tool tests** (`tools/__tests__/*.test.ts`) run the CLIs as child processes under jest; coverage is collected over `src/**` only.
- **expo-doctor:** `npx expo-doctor` (run 2026-12-01 with user approval) reports "20/20 checks passed. No issues detected!"; `npx expo install --check` reports "Dependencies are up to date".

## Spec Change Log

## Review Triage Log

| # | Source | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | VG, BH, ECH | Coverage fixture proves only the core-domain 90 % threshold; finance-domain 90 % and global 80 % are unproven | medium | patch | Pre-verified by VG: removing `global` or mistyping the finance `DOMAIN_DIRS` entry keeps `check:gates` green. |
| 2 | VG, BH, ECH | Most `import/no-restricted-paths` zones, the `except` forms and the domain-block phosphor ban have no lint fixture; header comment claims every rule is proven | medium | patch | Pre-verified by VG: changing `except: ['./db']` or dropping `phosphorRoot` from the domain block leaves `check:gates` green. |
| 3 | BH, ECH | Domain purity regex misses React/Expo-family packages (`react-i18next`, `@expo-google-fonts/*`, `phosphor-react-native/...`) | low | patch | `^(react|...)(/.*)?$` does not match `react-i18next`; `@expo/[^/]+` does not match `@expo-google-fonts/inter`. Spine: domain never imports React or Expo. |
| 4 | BH, ECH | Network ban misses `import { fetch } from 'expo/fetch'`, computed `globalThis['fetch']`, `WebSocket`/`EventSource` | medium | patch | Selector only matches non-computed member access; imported `fetch` is not a global. `expo/fetch` ships inside `expo`, so accidental use is plausible. Destructuring bypass rejected: deliberate evasion, needs extra selectors. |
| 5 | ECH | `NET_ALLOWED` exempts all of `src/survey/**`, including domain/ui | false | reject | Frozen I/O matrix row "Fetch in allowed place" explicitly allows `src/survey/**`. |
| 6 | BH, ECH | `src/platform/**` has no zone; it can import core/modules/`src/ui` | medium | patch | ECH verified `platform/db` → `finance/app` lints clean. The spine diagram has platform as a sink (no outgoing edges). |
| 7 | BH, ECH | Shared `src/ui/**` has no zone; it can import module infra | medium | defer | Real (ECH verified), but the spine matrix and diagram define no allowed imports for `src/ui`; deciding them is a spine change. |
| 8 | BH, ECH | `check:deps` inspects only `dependencies`; banned SDKs in dev/optional deps pass | medium | patch | ECH verified `expo-updates` in `optionalDependencies` exits 0. Expo autolinking links installed native modules regardless of dependency field. Lockfile scan rejected: transitive `react-dom` comes from expo-router, and the intent bans direct installs. |
| 9 | BH | Build tools (`typescript`, `drizzle-kit`, `jest-expo`, `wrangler`) in the runtime allowlist | false | reject | Frozen intent: the allowlist lists the spine Stack packages, and those are in the Stack table. |
| 10 | BH | Polyfill is not the first import because `main` is `expo-router/entry` | false | reject | expo-router loads route modules lazily via `loadRoute()`, and dev-only validation walks from the root layout first. No module that uses random values is evaluated before `app/_layout.tsx`. |
| 11 | BH | `userInterfaceStyle: "light"` blocks System theme | false | reject | Theming is excluded by the frozen intent (Story 1.3). Switching to `automatic` now, without a theme, would render black text on dark backgrounds. |
| 12 | BH, ECH | `assets/splash-icon.png` is committed but unreferenced | low | patch | No splash config or plugin references it. Fix is a deletion. |
| 13 | BH, ECH | check-locales: an empty object and a string leaf at the same key compare equal | low | patch | `flattenKeys({c:{}})` and `flattenKeys({c:'z'})` both yield `['c']`. Fix is a direct change to the empty-object marker. |
| 14 | BH, ECH | check-locales: dotted keys collide with nested paths | false | reject | i18next's default `keySeparator` is `.`, so `"a.b"` and `{a:{b}}` resolve to the same key; treating them as equal is correct. |
| 15 | BH, ECH | check-locales ignores non-string leaves and placeholder mismatches | false | reject | Frozen intent is vi/en key parity (spine AD-12 "key parity check"); value validation is outside it. |
| 16 | BH | CI lacks expo-doctor / `expo install --check` / export smoke steps | false | reject | Frozen intent fixes the CI gate set as the six npm scripts; `npm ci` against the committed lockfile prevents version drift. |
| 17 | BH | CI runs twice per PR commit (unfiltered `push` + `pull_request`; concurrency keyed on differing refs) | low | patch | Confirmed in `ci.yml`. Every PR hits it. Fix: restrict `push` to `main`. Tag pinning of actions rejected: not a defect. |
| 18 | BH | `engines.node >=22` only warns on `npm ci` | low | patch | npm enforces `engines` only with `engine-strict`. Fix: add `.npmrc` with `engine-strict=true`. |
| 19 | BH | No `no-console` lint rule | false | reject | Frozen intent enumerates the gates; console stripping is a production build concern, not one of them. |
| 20 | BH, ECH | `run-tool.ts`/`check-gates.mjs`: no spawn timeout; null stdout prints `"null"` | low | reject | Spawning `process.execPath` practically never fails; a hang is bounded by the CI job timeout. Fix adds options and branches. |
| 21 | BH, ECH | `check-deps` CLI edge cases (flag as value, null package.json) are untested | low | reject | Internal tool with fixed callers; unlikely in practice; fix adds branches. |
| 22 | BH | Spec Design Notes and Verification command are stale | low | reject | Fix edits this build's spec. |
| 23 | ECH | Zone paths resolve against `process.cwd()`; running ESLint from a subdirectory silently disables boundaries | low | patch | `import/no-restricted-paths` defaults `basePath` to cwd. Fix: `basePath: __dirname`, a one-property correction. |
| 24 | ECH | A non-fixture file in `gate-fixtures/lint/` aborts the whole run | false | reject | It fails loudly with a clear header error, which is correct behavior. |
| 25 | ECH | Boundary fixtures depend on scaffold `.gitkeep` files | false | reject | If those files go, `check:gates` fails loudly; this is documented in the Implementation Notes. |
| 26 | ECH | Spec task lists `index.ts` but none exists | false | reject | `main` is `expo-router/entry`, so no `index.ts` is needed; there is no bad outcome. |
| 27 | ECH | Several dependencies use `~` ranges | false | reject | The frozen intent pins only the Stack-table versions, all of which are exact; the others come from `npx expo install` and are locked by `package-lock.json`. |
