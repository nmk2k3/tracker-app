---
title: 'Story 1.2 (part 1): Local database and safe migrations'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: '0611dc3f3e599a1bc7ae2ac156ace3341b42dbec'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Trabit has no persistence. Later stories need a local SQLite database whose upgrades cannot destroy the user's only copy of their data, and a way to test database code in jest without a device.

**Approach:** Add expo-sqlite + drizzle with the core schema and real `drizzle/` migrations. A startup gate excludes the iOS SQLite directory from backup, opens the DB, backs it up before any pending migration, migrates, and shows a blocking retry screen on failure. `platform/db` also runs on a Node SQLite driver with the same migrations.

## Boundaries & Constraints

**Always:**
- Versions exactly as the spine: expo-sqlite 58.0.18, drizzle-orm 0.45.4, drizzle-kit 0.31.11, uuid 14.0.3, expo-localization 58.0.5. Runtime deps stay on `deps-allowlist.json`; test-only tooling is devDependencies.
- Core tables per AD-3/AD-8 in `src/core/infra/schema.ts`: `tracker`, `entry`, `setting`; UUIDv7 text PKs; `created_at`/`updated_at` UTC ISO on every row; `entry` has `occurred_on` (`YYYY-MM-DD`), `value` INTEGER, nullable `kind`, nullable `subject_key`, `note`, nullable `deleted_at`.
- `trabit.db` is opened with `openDatabaseSync(name, { enableChangeListener: true })`, only after the iOS backup exclusion is set. A pending migration first copies the DB to `trabit.db.bak` (one copy). No route renders until migrations succeed.
- `platform/db` exposes `runInTransaction(fn(tx))` and runs on both expo-sqlite and a Node driver.
- **Decision (2026-12-01):** the error screen's strings are keys in `locales/{vi,en}.json`, shown in Vietnamese if the device locale starts with `vi`, else English (via `expo-localization`). This holds after Story 1.3 too, since the language setting lives in the DB.

**Never:**
- No repositories, commands, settings port, seeding, finance tables, i18n runtime or theming (Story 1.2 part 2, 1.3–1.5).
- No hand-edited or hand-merged migration SQL; no data in migrations; no drop/rename.
- No AsyncStorage/MMKV, no expo-file-system, no `ios/`/`android/` folders.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Fresh install | No DB file | Migrations run, routes render | No `.bak` written |
| Up to date | All migrations applied | No backup, no migration, routes render | N/A |
| Pending migration | DB at an older schema with rows | `.bak` equals pre-migration DB, then migrate; rows kept | N/A |
| Migration fails | Fault-injected broken migration | `.bak` equals pre-migration DB; blocking retry screen; no route renders | Retry re-runs startup |
| Device locale | `vi-VN` / `en-US` / `fr-FR` on the error screen | vi / en / en strings | N/A |

</frozen-after-approval>

## Code Map

- `package.json`, `deps-allowlist.json`, `tools/check-deps.mjs` -- Story 1.1; new runtime deps must pass `check:deps`.
- `jest.config.js` -- factory with coverage thresholds; extend, never replace. uuid 14 is ESM-only (no CJS, no react-native condition): add `uuid` to jest-expo's `transformIgnorePatterns` allow-list.
- `eslint.config.js` -- AD-2 zones: `platform/` imports no core/module/`src/ui`; core `infra` may use only `platform/db`. Do not loosen.
- `tools/check-gates.mjs`, `tools/gate-fixtures/` -- every new CI gate gets a known-bad fixture asserted here.
- `app/_layout.tsx` -- keep `react-native-get-random-values` as first import; the gate wraps `<Stack />` here.
- drizzle-orm 0.45.4 has no `node:sqlite` driver: use `better-sqlite3` 13.2.0 (Node ≥ 22, prebuilt, dev-only) with `drizzle-orm/better-sqlite3` and its folder migrator `migrate(db, { migrationsFolder })`. Both drivers run the same `drizzle/*.sql`.
- drizzle-kit `defineConfig({ dialect: 'sqlite', driver: 'expo', schema, out: './drizzle' })` emits `drizzle/migrations.js` importing `.sql`: needs `babel-plugin-inline-import` (`extensions: ['.sql']`) in `babel.config.js` and `sourceExts.push('sql')` in `metro.config.js`. `drizzle-kit check` is offline.
- Pending detection: `__drizzle_migrations.created_at` stores the journal `when`; pending = table missing on a DB that has user tables, or max journal `when` > max `created_at`. `useMigrations` has no pre-migrate hook, so call `migrate()` from `drizzle-orm/expo-sqlite/migrator`.
- expo-sqlite 58: `backupDatabaseSync({ sourceDatabase, destDatabase })`; `defaultDatabaseDirectory` (iOS `<Documents>/SQLite`, backed up by default); no exclusion option. Autolinking scans `./modules`; `expo-modules-core` ships with `expo`.

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `package-lock.json` -- `npx expo install expo-sqlite expo-localization`; drizzle-orm, uuid exact; devDeps drizzle-kit, better-sqlite3, @types/better-sqlite3, babel-plugin-inline-import, @testing-library/react-native; scripts `db:generate`, `check:migrations` -- stack
- [x] `drizzle.config.ts`, `babel.config.js`, `metro.config.js`, `jest.config.js` -- drizzle-kit expo config, `.sql` inline import, uuid transform -- tooling
- [x] `src/core/infra/schema.ts`, `drizzle/` -- core tables, unique `tracker.module_key`, unique `setting.key`, index `entry(tracker_id, occurred_on)`; first migration generated by drizzle-kit -- AD-3, AD-8, AD-19
- [x] `modules/backup-exclusion/` -- local Expo module: iOS Swift sets `isExcludedFromBackup` on a directory, creating it if missing; no-op elsewhere; TS wrapper -- AD-20
- [x] `src/platform/db/` -- lazy DB open, driver factory (expo-sqlite; better-sqlite3 in-memory per test with real migrations), `runInTransaction`, `newId()` (uuid v7), `nowIso()`, pending detection, startup routine (exclude → open → backup if pending → migrate), `useDatabaseStartup()` returning `loading | ready | error` plus `retry` -- AD-16, AD-19, TC-2
- [x] `app/_layout.tsx`, `src/ui/` -- gate: nothing renders while loading, blocking error screen with retry on failure, `<Stack />` when ready -- AD-19
- [x] `locales/vi.json`, `locales/en.json` -- error-screen strings (`core.dbError.*`) -- AD-12
- [x] `.github/workflows/ci.yml`, `tools/check-gates.mjs`, `tools/gate-fixtures/` -- `check:migrations` in CI plus a broken-journal fixture -- AC 2
- [x] colocated `*.test.ts[x]` -- every I/O matrix row; upgrade harness migrating each DB in `drizzle/fixtures/` (empty until Story 6.1) plus empty → current -- TEA P0-001, P0-002, P0-017, TC-2

**Acceptance Criteria:**
- Given the app config and startup routine, when unit tests run, then `android.allowBackup` is `false` and the iOS exclusion runs on the SQLite directory before `openDatabaseSync` (TEA P0-017).
- Given CI, when it runs, then `check:migrations` passes and its gate fixture fails as expected in `check:gates`.
- Given a fresh clone, when `npm ci` and every gate script run, then each exits 0 with coverage thresholds met.

## Implementation Notes

- `check:migrations` is `tools/check-migrations.mjs`: `drizzle-kit check` (fails on snapshot collisions) made strict, because drizzle-kit only *warns* on a journal entry whose `when` does not increase, and the migrator then silently skips it. It also checks each journal tag has its `.sql` and is imported by `drizzle/migrations.js`. Two gate fixtures: `tools/gate-fixtures/migrations/{collision,out-of-order}`.
- Pending detection (`platform/db/migration-status.ts`) returns `fresh | pending | current`: `fresh` (no user tables) migrates without a backup, `pending` backs up then migrates, `current` does neither.
- The gate is `src/ui/database-gate.tsx` (testable outside `app/`, where a test file would become a route); `app/_layout.tsx` wraps `<Stack />` in it.
- `babel.config.js` uses `expo/internal/babel-preset` because `babel-preset-expo` is nested under `expo/` and not resolvable from the project root.
- `@testing-library/react-native` 14 needs its peer `test-renderer` (devDependency). `drizzle/migrations.d.ts` types the generated `migrations.js`.
- On iOS a missing `BackupExclusion` native module throws, so the DB is never opened without the exclusion (the startup shows the retry screen instead).

## Spec Change Log

## Review Triage Log

## Design Notes

The DB handle is created by the startup routine, never at module scope, so the exclusion always precedes the first open. Keep the routine driver-agnostic (`hasPending`, `backup`, `migrate` behind a small adapter) so jest fault-injects it on better-sqlite3. The iOS exclusion is a local Expo module because expo-sqlite has no such option and expo-file-system is off the allowlist; jest mocks it, and AD-20 verifies it on a preview build before release.

## Verification

**Commands:**
- `npm ci && npm run typecheck && npm run lint && npm test && npm run check:deps && npm run check:locales && npm run check:migrations && npm run check:gates` -- expected: all exit 0
- `npx expo export --platform android --output-dir <scratch>` -- expected: bundle builds with `migrations.js` inlined
- `npx expo-doctor` -- expected: no issues (ask the user to run it if auto mode blocks it)

| # | Source | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | VG | No test renders `app/_layout.tsx`; dropping `DatabaseGate` from the root layout keeps every test green | medium | patch | Pre-verified by VG: only `database-gate.test.tsx` uses the gate, and `app/` is outside coverage. |
| 2 | VG, BH | Upgrade harness compares only row counts and applied migrations, not schema or row values | medium | defer | Pre-verified by VG. The block is dormant (no fixtures) until Story 6.1 and cannot be exercised now. Deferred with the tightening needed. |
| 3 | ECH, BH | Downgrade (applied `created_at` > newest journal `when`) reads as `current` | low | reject | Android refuses version downgrades without an uninstall, iOS has no downgrade, and there is no restore-newer-DB path. Fix adds a status and a branch. |
| 4 | ECH | Non-numeric `created_at` gives NaN → `current` | false | reject | drizzle always writes the numeric journal `when`; no writer produces another value. |
| 5 | ECH | Migrations table with rows but no user tables reads as `fresh` | false | reject | Unreachable: migrations are additive-only and nothing drops tables. |
| 6 | ECH | User tables without a migrations table (legacy DB) block forever | false | reject | No pre-drizzle database exists; this is the first schema ever shipped. |
| 7 | ECH | A corrupt existing `trabit.db.bak` makes `backupDatabaseSync` fail on every start | maybe-false | defer | Unverified: needs a device test of `backupDatabaseSync` onto a non-database destination. If real it is medium (permanent lockout). |
| 8 | BH | Backup overwrites the previous `.bak` non-atomically | false | reject | The SQLite backup API writes the destination under its own journal, so `.bak` is either the old or the new copy. The main DB is untouched until the backup succeeds. |
| 9 | BH | A retry re-backs up a half-migrated DB because expo-sqlite migrations might not be atomic | false | reject | `drizzle-orm/expo-sqlite/migrator` calls `db.dialect.migrate(migrations, db.session)`, the sync dialect's `BEGIN`/`ROLLBACK` path that the better-sqlite3 tests exercise. |
| 10 | BH | Atomicity is untested on the expo driver | false | reject | Same code path as #9, verified in `sqlite-core/dialect.js`. |
| 11 | ECH | `close()` throwing in the catch masks the original error | low | reject | Closing a just-opened handle practically never throws; fix adds a try. |
| 12 | ECH | `PRAGMA foreign_keys` throwing leaks the handle | low | reject | A constant PRAGMA on a freshly opened handle does not fail in practice; fix adds a branch. |
| 13 | ECH | `extendMigrations` filter drops everything if the repo path contains "fixtures" | low | patch | `!src.includes('fixtures')` tests the absolute path. Fix: test the path relative to the migrations folder (a direct correction). |
| 14 | ECH | Upgrade test throws TypeError on a fixture without `__drizzle_migrations` | false | reject | Dormant, and it fails loudly. |
| 15 | ECH | `check-migrations` stack-traces on malformed `_journal.json` or a spawn failure | false | reject | It fails loudly, which is correct gate behavior. |
| 16 | BH | `schema.ts` edits without `db:generate` pass the gate | low | reject | Integration tests run on the real migrations, so code using an ungenerated column fails there. Diff-based generate checking needs non-interactive generate plumbing, which is more than a direct fix. |
| 17 | BH | The `migrations.js` check is loose (skips when missing; substring match) | false | reject | A missing or mismatched `migrations.js` breaks `typecheck` and `expo.test.ts`, which import it. |
| 18 | BH | No CHECK constraints for enum, date format or JSON | false | reject | The spine puts validation in domain and commands (AD-9); the intent asks for no DB-level constraints. |
| 19 | BH | Android 12+ device-to-device transfer ignores `allowBackup: false` without `dataExtractionRules` | medium | defer | Platform behavior for apps targeting 31+. The spine (AD-20) prescribes only `allowBackup: false`, so closing this is a spine and config-plugin decision. |
| 20 | BH | Startup errors are never logged | low | patch | The error sits in hook state and is never surfaced. Fix: `console.error` under `__DEV__` (spine: console only in development). |
| 21 | BH | A persistent failure leaves the user stuck with no restore or export path | medium | defer | Real, but the spine (AD-19) defines only a blocking retry screen; a restore-from-`.bak` flow is a product and spine decision. |
| 22 | BH | Error copy "your data is still there" can be untrue (corruption) | low | patch | It is shown for every failure. Fix: neutral wording (a direct copy change). |
| 23 | BH | Blank screen while a slow backup or migration runs | low | reject | Needs a held splash (`expo-splash-screen`, not allowlisted) or themed loading UI (Story 1.3). |
| 24 | BH | Retry `Pressable` has no visual affordance | false | reject | Theming is excluded by the frozen intent (Story 1.3). |
| 25 | BH | The `platform/db` index re-exports the expo driver, forcing every consumer's tests to mock it | medium | patch | `index.ts` re-exports `startAppDatabase`/`useDatabaseStartup`, which import `expo-sqlite`. Part 2 repositories import `runInTransaction` from here. Fix: drop those re-exports and import startup modules directly. |
| 26 | BH | Inline `start` lambda restarts the effect each render | false | reject | The app never passes `start` (it defaults to the stable `startAppDatabase`); only tests pass a stable function. |
