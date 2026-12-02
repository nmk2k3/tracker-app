---
title: 'Story 1.2 (part 2): Generic tracker core'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: '60180944704ce61fcdacf73b90238f1b81071770'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Part 1 created the core tables but nothing writes or reads them. Later stories need tombstone-aware core repositories, tracker commands that keep finance private, a settings port that accepts only declared keys, and a finance tracker that exists exactly once after startup.

**Approach:** Add core repositories (`tracker`, `entry`, `setting`) taking `tx`, core commands `defineTracker`, `setTrackerPrivacy`, `getSetting`/`setSetting`, the core operation `upsertModuleTracker(tx, …)`, and finance `ensureSeeded(tx)` run inside the startup gate after migrations.

## Boundaries & Constraints

**Always:**
- Commands live in `app/`, return `{ ok: true, value } | { ok: false, code }` (code = namespaced i18n key present in both locale files), never throw on expected failures, and each opens exactly one `runInTransaction`. Repositories and core operations take `tx` and never open a transaction (AD-9, AD-16).
- Repository reads exclude rows whose `deleted_at` is set (AD-17). New rows get `newId()` (UUIDv7) and `nowIso()` for `created_at`/`updated_at`; updates bump `updated_at` (AD-8).
- The finance tracker is found by `module_key = 'finance'` and seeded with `primitive = 'amount'`, `privacy = 'private'`, `privacy_locked = true`; seeding is idempotent and never creates wallets (AD-15, AD-18).
- Setting keys are declared with their owner in `src/core/domain/settings-keys.ts`: `core.language`, `core.theme`, `core.currency`, `core.setupDoneAt`, `core.installedOn`, `finance.lastWalletId`, `finance.calendarView`, and the patterns `survey.voted.<id>`, `survey.choice.<id>`, `survey.cardDismissed.<id>` (AD-9).
- Core never imports finance; finance writes core tables only by calling core operations with `tx` (AD-2, AD-16).
- No route renders until migrations and seeding succeed; a seeding failure shows the same blocking retry screen (AD-19).

**Never:**
- No finance tables, wallets, categories, entry commands, i18n runtime, theming or UI beyond wiring the gate (Stories 1.3–1.5).
- No schema change or new migration unless a missing index or constraint is required; if one is, generate it with drizzle-kit, never hand-written.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Seed twice | `ensureSeeded(tx)` run twice | Exactly one finance tracker with the locked private values; same id both times | N/A |
| Other primitive | `defineTracker({ primitive: 'duration', name })` | `ok`; data-only tracker (`module_key` null, `privacy` private, unlocked); no other table written | N/A |
| Blank name | `defineTracker` with an empty or whitespace name | `{ ok: false, code: 'core.trackerNameRequired' }`; nothing written | Never throws |
| Locked privacy | `setTrackerPrivacy(financeId, 'shareable')` | `{ ok: false, code: 'core.trackerPrivacyLocked' }`; row unchanged | Never throws |
| Unlocked privacy | `setTrackerPrivacy(durationId, 'shareable')` | `ok`; privacy updated, `updated_at` bumped | N/A |
| Unknown tracker | `setTrackerPrivacy(unknownId, …)` | `{ ok: false, code: 'core.trackerNotFound' }` | Never throws |
| Declared setting | `setSetting('core.theme', 'dark')` then `getSetting` | Round-trips; second write updates the same row | N/A |
| Pattern setting | `setSetting('survey.voted.s1', '1')` | `ok` | N/A |
| Undeclared setting | `getSetting`/`setSetting` with `foo.bar`, `core.unknown` or `survey.voted.` | `{ ok: false, code: 'core.settingKeyUnknown' }` | Never throws |
| Missing setting | `getSetting('core.theme')` with no row | `{ ok: true, value: null }` | N/A |
| Tombstoned entry | Entry with `deleted_at` set | Excluded from entry repository reads | N/A |
| Seeding fails | Fault-injected seed error at startup | Blocking retry screen; no route renders; retry re-runs | Retry re-runs startup |

</frozen-after-approval>

## Code Map

- `src/core/infra/schema.ts` -- `tracker`, `entry`, `setting` tables (part 1). `tracker.module_key` unique (NULLs allowed), `setting.key` unique.
- `src/platform/db/index.ts` -- `runInTransaction`, `getDatabase`, `newId`, `nowIso`, `Transaction`. It no longer re-exports the device driver, so core and finance code and tests import it without mocks.
- `src/platform/db/node.ts` -- `createTestDatabase()`: fresh in-memory DB with the real migrations, installed for `runInTransaction`; call per test and close afterwards.
- `src/platform/db/use-database-startup.ts`, `src/platform/db/expo.ts` (`startAppDatabase`), `src/platform/db/database.ts` (`ensureDatabase` installs the db only after `start` resolves) -- seeding must run after the db is installed, inside the same attempt, so a failure reaches the error state.
- `src/ui/database-gate.tsx` (takes an optional `start`), `app/_layout.tsx`, `src/ui/root-layout.test.tsx` -- compose seeding in `app/_layout.tsx` (routes may import several modules; `src/ui` and core must not import finance); extend the root-layout test.
- `eslint.config.js` zones -- finance `app/` may import core `domain`/`app` and `platform`, not core `infra`; core `infra` may import only `platform/db`. `src/core/domain/` now gets source files, so the 90 % domain coverage threshold starts applying.
- `locales/{vi,en}.json` -- add the new error codes; `check:locales` enforces parity.

## Tasks & Acceptance

**Execution:**
- [x] `src/core/domain/` -- tracker types (`TrackerPrimitive` = `amount | duration | count | yes_no | nested`, `Privacy`), `settings-keys.ts` with owners and `isDeclaredSettingKey(key)` (exact keys plus `<prefix>.<non-empty id>` patterns), unit tests -- AD-3, AD-9
- [x] `src/core/infra/` -- `tracker-repository.ts`, `entry-repository.ts` (insert, find by id, list by tracker; all exclude tombstones), `setting-repository.ts` (get, upsert by key); integration tests on `createTestDatabase()` -- AD-16, AD-17
- [x] `src/core/app/` -- `defineTracker`, `setTrackerPrivacy`, `getSetting`, `setSetting` commands and the `upsertModuleTracker(tx, { moduleKey, primitive, name, privacy, privacyLocked })` operation (insert or return the existing row by `module_key`); integration tests for every matrix row they own -- AD-15, AD-18, CAP-8
- [x] `src/trackers/finance/app/` -- `ensure-seeded.ts` (`ensureSeeded(tx)` calls `upsertModuleTracker`) and `seedFinance()` (one transaction), with tests -- AD-18
- [x] `app/_layout.tsx`, startup composition -- after the database starts, run `seedFinance()` within the same startup attempt so a failure shows the retry screen; extend `src/ui/root-layout.test.tsx` with the seeding-failure row -- AD-19
- [x] `locales/vi.json`, `locales/en.json` -- `core.trackerNameRequired`, `core.trackerPrivacyLocked`, `core.trackerNotFound`, `core.settingKeyUnknown` -- AD-12

**Acceptance Criteria:**
- Given a fresh clone, when `npm ci` and every gate script run, then each exits 0, with the 90 % `src/core/domain` coverage threshold now enforced and met.
- Given the finance tracker seeded at startup, when any caller asks `core/app` to change its privacy, then it is rejected (TEA P1-005).

## Implementation Notes

- Spec self-approved on 2026-12-01 under the user's standing instruction to proceed on recommended options without checkpoints; kept unsplit (~2,000 tokens, single goal).

- `ensureDatabase(start, init?)`, `useDatabaseStartup` and `DatabaseGate` take an optional `init` (module seeding) run after the database is installed; `openMigratedTestDatabase()` was added to `platform/db/node.ts`.

## Spec Change Log

## Review Triage Log

## Design Notes

The seeded finance tracker stores `name = 'finance'`; the UI will resolve its label from i18n by `module_key` in a later story. Data-only trackers default to `privacy = 'private'`, the safe side of AD-15. Setting values are strings; callers serialise.

## Verification

**Commands:**
- `npm ci && npm run typecheck && npm run lint && npm test && npm run check:deps && npm run check:locales && npm run check:migrations && npm run check:gates` -- expected: all exit 0
- `npx expo export --platform android --output-dir <scratch>` -- expected: bundle builds

| # | Source | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | VG, BH | Nothing checks that every `CORE_ERRORS` code exists in both locale files | medium | patch | Pre-verified by VG: deleting a key from both files keeps `check:locales` and the command tests green. |
| 2 | ECH, BH | `current` is installed before `init` (seeding) finishes, so other callers could see an unseeded DB; the `getDatabase` comment is now wrong | low | patch | No caller can run during seeding (nothing renders before the gate is ready), so the reachable defect is the misleading comment. Fix: correct the comment. |
| 3 | ECH | `setDatabase` during an in-flight start lets the stale attempt overwrite it | false | reject | Only tests call `setDatabase`, never concurrently with a start. |
| 4 | ECH, BH | `setDatabase(null)` drops an `opened` handle without closing it | false | reject | Only tests call `setDatabase`; in the app the opened handle is intentionally kept for the retry. |
| 5 | ECH, BH | A second, different `init` is ignored; an inline `init` closure re-runs the effect | false | reject | The app has one caller, which passes the module-level `seedModules` (a stable reference). |
| 6 | ECH, BH | No runtime validation of primitive, privacy, name type or setting value | low | reject | Callers are typed TS with no untyped input path (no forms, deep links or imports yet). Fix adds codes and branches. |
| 7 | ECH, BH | `setTrackerPrivacy` to the current value still writes and bumps `updated_at` | low | patch | Confirmed: there is no early return. Fix: return the row unchanged when privacy is already equal (a direct correction). |
| 8 | ECH, BH | `upsertModuleTracker` does not reconcile a drifted finance row | false | reject | No writer can drift it: `setTrackerPrivacy` rejects locked trackers and nothing else updates `tracker`. |
| 9 | ECH | Retry after a seeding failure re-runs only seeding, not migrations | false | reject | Migrations already succeeded on that handle, so re-running them is a no-op. Retry re-runs every step that failed. |
| 10 | BH | `setSetting` accepts any string for a declared key; no delete | false | reject | Spec Design Notes: values are strings and callers serialise. Per-key validation belongs to each owning command. |
| 11 | BH | `insertEntry` does not check `occurredOn` format or that `trackerId` exists | false | reject | `PRAGMA foreign_keys = ON` (part 1) rejects a dangling `tracker_id`; date validation belongs to the entry commands (Story 1.5). |
| 12 | BH | No lint fixture for finance `app/` importing core `infra` | low | patch | The zone exists but is unproven. Fix: one fixture plus an `@expect`. |
| 13 | BH | `root-layout.test.tsx` uses a persistent `mockResolvedValue` that leaks into later tests | low | patch | `clearAllMocks` keeps implementations. Fix: `mockResolvedValueOnce` or a reset in `afterEach`. |
| 14 | BH | Spec Code Map is not updated for the `init` parameter | low | reject | Fix edits this build's spec; recorded in Implementation Notes instead. |
| 15 | BH | `Result.code` is a plain string; `FINANCE_MODULE_KEY` will be duplicated; tests mix raw SQL and drizzle rows | false | reject | #1's test pins the codes to the locales; no duplicate of the key exists today; the test style difference has no defect. |
