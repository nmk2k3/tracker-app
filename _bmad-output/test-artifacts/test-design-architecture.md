---
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-11-30'
workflowType: 'testarch-test-design'
inputDocuments:
  - _bmad-output/specs/spec-tracker-app/SPEC.md
  - _bmad-output/specs/spec-tracker-app/tracker-core.md
  - _bmad-output/specs/spec-tracker-app/finance-rules.md
  - _bmad-output/specs/spec-tracker-app/deferred-scope.md
  - _bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/epics.md
---

# Test Design for Architecture: Trabit v1

**Purpose:** The architecture-level concerns, testability gaps and NFR requirements that must be settled before test development starts. This document is the agreement between test planning and engineering. The test recipe is in [test-design-qa.md](test-design-qa.md).

**Date:** 2026-11-30
**Author:** nmk (with TEA Master Test Architect)
**Status:** Architecture Review Pending
**Project:** tracker-app (Trabit v1)
**PRD Reference:** `specs/spec-tracker-app/SPEC.md` (used in place of a PRD)
**ADR Reference:** `architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md` (AD-1 … AD-21)

---

## Executive Summary

**Scope:** The Trabit v1 offline mobile finance tracker (Expo, Android and iOS) and the anonymous survey worker (Cloudflare Workers and D1).

**Business context:** The app is solo-built and self-funded, with no deadline. It wins on trust and speed: balances must match the user's wallet, entry takes ≤ 3 taps, and a week of backfill takes < 5 min. The data exists only on the phone, so a defect that corrupts or loses data has no recovery path.

**Key architecture decisions:**

- Pure `domain/` layer; figures are derived and never stored (AD-2, AD-6)
- SQLite through drizzle is the only persistence; migrations are additive-only and the DB is backed up before each migration (AD-16, AD-19)
- The single network port is `platform/net`, used by `src/survey` only; OS backup is off (AD-11, AD-20)

**Expected scale:** one device and one user, with years of entries. The data-volume target is **UNKNOWN**.

**Risk summary:**

- **Total risks:** 19: 7 high (≥ 6), 6 medium, 6 low. None is critical (9).
- **Test effort:** ~48 scenarios, ~1.5–2.5 weeks of test work plus ~2–3 days of test infrastructure, spread across Epics 1–6 (see QA doc).

---

## Quick Guide

### 🚨 BLOCKERS: Team Must Decide

Resolve these before Story 1.2 or 1.5 is implemented. Without them, integration tests cannot be written:

1. **TC-1: Injectable clock.** `core/domain/calendar` must take a clock (today, time zone, a midnight or foreground trigger) that tests can set. Without it, R-05 and R-09 can't be tested deterministically. (Owner: Dev, before Story 1.6)
2. **TC-2: `platform/db` runs under Node.** `runInTransaction` and the repositories must accept a Node SQLite driver that applies the same `drizzle/` migrations, so commands can be tested under jest. Without it, R-01, R-02, R-10 and R-14 can only be tested on a device. (Owner: Dev, Story 1.2)
3. **TC-3: Mobile E2E tool.** Decide on Maestro (recommended) for development and preview builds. Today only jest-expo is named, and FR2, FR3, FR4 and the store smoke test are manual. (Owner: Founder, before Epic 2)

### ⚠️ HIGH PRIORITY: Team Should Validate

1. **TC-4: Migration fixture per release.** At every store release, save a seeded DB of that schema to `drizzle/fixtures/<version>.db`. The AD-19 upgrade test depends on these fixtures. (Approve: Founder, Story 1.2 / 6.1)
2. **TC-5: Runtime egress check.** Capture network traffic from the preview build while the full smoke flow runs. The only request should be `POST /v1/vote`. (Approve: Founder, Story 6.1)
3. **TC-6 / TC-7: Release check methods.** Name the reference low-end Android device for the < 1 s cold-start target, and choose how backup exclusion is verified. (Approve: Founder, Story 6.1)
4. **R-19: Remove `src/platform/lock` from epics.md.** It contradicts AD-13. **Done 2026-11-30.**

**Decided 2026-11-30:** Maestro is the E2E tool (TC-3). Coverage gates are ≥ 90% domain and ≥ 80% overall. The TEA acceptance criteria are folded into the stories in `epics.md`.

### 📋 INFO ONLY: Solutions Provided

1. **Test strategy:** low-level first. Domain unit tests make up about 35% of scenarios and command integration tests on Node SQLite another 35%. Component, worker API, CI gates, E2E and release checks cover the rest.
2. **Tooling:** jest-expo with RN Testing Library; a Node SQLite driver for integration tests; Playwright API tests (playwright-utils) or Miniflare for the worker; Maestro for E2E.
3. **Tiered CI:** every PR runs lint, types, unit, integration, component and worker tests (< 10 min). Maestro runs nightly. Device checks run before each release.
4. **Coverage:** 48 scenarios: 18 P0, 21 P1, 7 P2, 2 P3.
5. **Quality gates:** P0 100%, P1 ≥ 95%, all 7 high risks mitigated before store release. Domain coverage ≥ 90%, overall ≥ 80%.

---

## For Architects and Devs: Open Topics

### Risk Assessment

**Total risks identified:** 19 (7 high-priority with score ≥ 6, 6 medium, 6 low)

#### High-Priority Risks (Score ≥ 6)

| Risk ID | Category | Description | P | I | Score | Mitigation | Owner | Timeline |
|---|---|---|---|---|---|---|---|---|
| **R-01** | **DATA** | Wallet balance or Money left is wrong across opening balance, transfers, tombstones, archive and `start_date` rules (CAP-4, AD-6) | 2 | 3 | **6** | Table-driven domain tests; command integration tests; invariant total = Σ wallets | Dev | Epic 1, 3 |
| **R-02** | **DATA** | A failed migration destroys the only copy of the user's data (AD-19, NFR13) | 2 | 3 | **6** | Upgrade test from per-release fixtures; fault-inject `.bak` and blocking screen | Dev | Story 1.2, each release |
| **R-03** | **SEC** | Data leaves the device beyond the vote, or the comment is sent without consent (SPEC egress constraint, AD-11) | 2 | 3 | **6** | Lint and allowlist gates; payload unit tests; preview-build network capture | Dev | Story 1.1, 5.2, release |
| **R-04** | **SEC** | OS backup copies the finance DB off the device (AD-20) | 2 | 3 | **6** | App-config assertion; startup exclusion test; device check per release | Dev | Story 1.2, 6.1 |
| **R-05** | **DATA** | Entries land on the wrong day or month (UTC vs local time, midnight rollover) (AD-7) | 2 | 3 | **6** | Injectable clock (TC-1); boundary tests at UTC+7, month and year edges, Monday-start weeks | Dev | Story 1.6, 2.1 |
| **R-06** | **DATA** | An amount is mis-parsed: currency exponent 0 vs 2, the 12-digit limit, or display-string parsing (AD-5) | 2 | 3 | **6** | Exhaustive numpad-reducer and `parseMoney` tests per currency | Dev | Story 1.3, 1.5 |
| **R-07** | **OPS** | No automated UI regression for core flows; the store smoke test is manual (Story 6.2/6.3) | 3 | 2 | **6** | Maestro flows on the preview build (TC-3) | Dev | Before Epic 2 |

#### Medium-Priority Risks (Score 3–5)

| Risk ID | Category | Description | P | I | Score | Mitigation | Owner |
|---|---|---|---|---|---|---|---|
| R-08 | PERF | Home becomes interactive in > 1 s on a low-end Android device (NFR2, AD-14) | 2 | 2 | 4 | Reference device; scripted cold-start measurement; lazy-chart check | Dev |
| R-09 | BUS | The sticky date writes the wrong date: writers list, edit-mode isolation, day-change reset (AD-7) | 2 | 2 | 4 | Store transition tests; 5-entries E2E flow | Dev |
| R-10 | DATA | Delete, restore or archive rules are violated (AD-10, AD-17) | 2 | 2 | 4 | Integration test for each rejection code | Dev |
| R-11 | TECH | The core becomes finance-shaped, which breaks CAP-8 (AD-3) | 2 | 2 | 4 | A Duration tracker defined on the core; import-matrix lint | Dev |
| R-12 | DATA | Home figures go stale after a write because a live query misses a table (AD-14) | 2 | 2 | 4 | E2E: every write type updates Home | Dev |
| R-13 | SEC | The worker persists IPs or logs, accepts invalid bodies, or returns results without the secret (AD-11) | 2 | 2 | 4 | Worker API test matrix; wrangler config assertion | Dev |

#### Low-Priority Risks (Score 1–3)

| Risk ID | Category | Description | P | I | Score | Action |
|---|---|---|---|---|---|---|
| R-14 | DATA | A partial write leaves an `entry` without its `fin_entry` (AD-16) | 1 | 3 | 3 | Fault-injection integration test |
| R-15 | BUS | A transfer is counted as income or spending (AD-4) | 1 | 3 | 3 | Invariant test |
| R-16 | OPS | Store privacy labels or the policy don't match what the app actually collects (NFR12) | 1 | 3 | 3 | Release checklist against the R-03 capture |
| R-17 | BUS | The category-uniqueness check or the `other` fallback is wrong (AD-10) | 2 | 1 | 2 | Domain unit tests |
| R-18 | BUS | A vi/en key is missing, or a compact format is wrong (AD-12) | 1 | 2 | 2 | CI parity check; pinned outputs |
| R-19 | TECH | Doc drift: epics.md lists `src/platform/lock`, which AD-13 removed | 2 | 1 | 2 | Fix the doc |

**Category legend:** TECH architecture · SEC security/privacy · PERF performance · DATA data integrity · BUS business logic/UX · OPS operations and release.

---

### NFR Testability Requirements

| NFR Category | Threshold / Requirement | Design Support | Gap / Decision Needed | Planned Evidence |
|---|---|---|---|---|
| Security / privacy | Only the vote and a consented comment leave the device; OS backup is off | Supported (AD-11, AD-20, lint, allowlist) | No runtime proof (TC-5); no verification method (TC-6) | CI lint and allowlist report; payload tests; network capture log; release checklist |
| Performance | Home interactive < 1 s on a low-end Android release build | Supported (AD-14) | Reference device **UNKNOWN**; data-volume target **UNKNOWN** | Cold-start timing log per release |
| Reliability | No data loss on upgrade; every feature works offline; atomic commands | Supported (AD-16, AD-19) | Fixture capture process (TC-4); Node DB driver (TC-2) | Upgrade test in CI; fault-injection tests; airplane-mode E2E |
| Maintainability | Every money, date and derived-figure domain function has unit tests; module boundaries enforced | Supported (conventions, AD-2) | Coverage % not set in the spine (proposed: ≥ 90% domain, ≥ 80% overall) | jest coverage report; lint report |
| Usability speed | ≤ 3 taps per entry; week of backfill < 5 min | Partial | Needs an E2E tool (TC-3) | Maestro tap-count flow; timed backfill session |

**Unknown thresholds:** the reference low-end Android device, the data-volume target (rows or years) for query performance, and the coverage percentage. Worker rate limiting is deferred by the spine.
**Assessment boundary:** final PASS/CONCERNS/FAIL belongs to `nfr-assess` once implementation evidence exists.

---

### Testability Concerns and Architectural Gaps

#### 1. Blockers to Fast Feedback

| Concern | Impact | What Architecture Must Provide | Owner | Timeline |
|---|---|---|---|---|
| **TC-1: No clock seam** | Date and sticky-date tests become non-deterministic | A clock port in `core/domain/calendar`, with `onDayChange` triggerable in tests | Dev | Before Story 1.6 |
| **TC-2: expo-sqlite is native-only** | Commands, transactions and migrations can't run in CI | A `platform/db` factory that accepts a Node SQLite driver and runs the real migrations | Dev | Story 1.2 |
| **TC-3: No mobile E2E tool** | 3-tap, backfill and smoke flows stay manual | A Maestro decision; stable `testID`s on entry-sheet chips, the numpad, the save button, day cells and Home figures | Founder | Before Epic 2 |

#### 2. Architectural Improvements Needed

1. **Migration fixtures (TC-4).** AD-19 requires an upgrade test "from every released schema" but gives no way to produce those schemas. Required: a release step that saves a seeded fixture DB. Without it, the upgrade test silently covers nothing. Owner: Dev, Story 6.1.
2. **Egress and backup verification (TC-5, TC-6).** Today the checks are static or "verified on a preview build" with no method. Required: a scripted network capture and a scripted backup check (Android `allowBackup` in the merged manifest; on iOS, a debug-only read of `NSURLIsExcludedFromBackupKey`). Without them, a privacy promise can regress unnoticed. Owner: Dev, Story 6.1.

### Testability Assessment Summary

#### What Works Well

- The pure `domain/` layer and derived figures allow money and date logic to be tested exhaustively without mocks.
- Commands return `{ok:false, code}` with namespaced codes, so negative paths can be asserted deterministically.
- Seeding goes through the real commands (`completeSetup`, `logEntry`, …), so no test-only seeding API is needed.
- One network port and a standalone worker give a narrow, mockable boundary.

#### Accepted Trade-offs

- **ADR checklist categories 3, 4, 6 and 8** (scalability, DR, monitorability, zero-downtime deploys) are mostly N/A. The app is single-device, offline and has no remote logging. The SPEC accepts data loss when a phone is lost.
- **No worker rate limiting** (deferred by the spine; survey stakes are low).

---

### Risk Mitigation Plans (Score ≥ 6)

#### R-01: Derived balances are wrong (Score 6, HIGH)
1. Keep all figure functions in `finance/domain`, each a pure function over rows (AD-6).
2. Enforce the archive and `start_date` rules in commands, using the codes `finance.walletArchived`, `finance.startAfterEntries` and `finance.walletBeforeStart`.

**Owner:** Dev · **Timeline:** Epic 1 (Story 1.7), Epic 3 · **Status:** Planned · **Verification:** P0-007…P0-011 pass.

#### R-02: Migration data loss (Score 6, HIGH)
1. Copy to `trabit.db.bak` before every pending migration.
2. On failure, show a blocking screen with retry.
3. Keep migrations additive-only and check them with `drizzle-kit check`.
4. Capture a fixture DB at each release (TC-4).

**Owner:** Dev · **Timeline:** Story 1.2, each release · **Status:** Planned · **Verification:** P0-001, P0-002.

#### R-03: Data egress (Score 6, HIGH)
1. Apply the ESLint `fetch`/XHR ban outside `platform/net`.
2. Check dependencies against `deps-allowlist.json` in CI.
3. Build the payload from `{surveyId, choice}` and add `comment` only when the consent box is ticked.

**Owner:** Dev · **Timeline:** Story 1.1, 5.2 · **Status:** Planned · **Verification:** P0-014, P0-015, P0-016.

#### R-04: OS backup (Score 6, HIGH)
1. Set `android.allowBackup: false` in the app config.
2. Set the iOS exclusion at startup before the DB opens.

**Owner:** Dev · **Timeline:** Story 1.2 · **Status:** Planned · **Verification:** P0-017, P0-018.

#### R-05: Date bucketing (Score 6, HIGH)
1. Make `calendar.today()` the single, injectable source of today.
2. Never derive a date from `toISOString()` (lint rule recommended).
3. Bucket by local date, with weeks starting on Monday.

**Owner:** Dev · **Timeline:** Story 1.6 · **Status:** Planned · **Verification:** P0-012, P0-013.

#### R-06: Amount parsing (Score 6, HIGH)
1. Use one numpad reducer with a canonical `{int, frac}` buffer.
2. Have `parseMoney(buffer, exponent)` never read display strings.
3. Make commands reject ≤ 0 and anything over `MAX_AMOUNT_MINOR`.

**Owner:** Dev · **Timeline:** Story 1.3 · **Status:** Planned · **Verification:** P0-003, P0-004.

#### R-07: No UI regression automation (Score 6, HIGH)
1. Adopt Maestro (TC-3).
2. Add `testID`s on critical controls.
3. Run the smoke flow on a preview build before each store track promotion.

**Owner:** Dev · **Timeline:** Before Epic 2 · **Status:** Planned · **Verification:** P1-018 runs green nightly.

---

### Assumptions and Dependencies

#### Assumptions
1. The worker runs on Cloudflare Workers and D1 (marked [ASSUMPTION] in the spine).
2. Weeks start on Monday (marked [ASSUMPTION] in AD-7).
3. A Node SQLite driver behaves the same as expo-sqlite for the SQL drizzle generates. Live-query reactivity is the exception and is covered only by E2E.

#### Dependencies
1. TC-1 and TC-2, required by Story 1.2 / 1.6.
2. The TC-3 Maestro decision, required before Epic 2.
3. A reference Android device and a fixture process, required by Story 6.1.

#### Risks to Plan
- **Risk:** a solo developer skips the slower Maestro suite.
  - **Impact:** R-07 and R-12 stay unmitigated.
  - **Contingency:** at minimum, run the smoke flow (P1-018) before every store track promotion.

---

**Next steps:** resolve the three 🚨 blockers, approve the ⚠️ items, then follow [test-design-qa.md](test-design-qa.md) for the test recipe.
