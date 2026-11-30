---
runScope: 'system-level'
runKey: 'system'
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-11-30'
inputDocuments:
  - _bmad-output/specs/spec-tracker-app/SPEC.md
  - _bmad-output/specs/spec-tracker-app/tracker-core.md
  - _bmad-output/specs/spec-tracker-app/finance-rules.md
  - _bmad-output/specs/spec-tracker-app/deferred-scope.md
  - _bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/epics.md
  - _bmad/tea/config.yaml
  - knowledge/adr-quality-readiness-checklist.md
  - knowledge/nfr-criteria.md
  - knowledge/test-levels-framework.md
  - knowledge/risk-governance.md
  - knowledge/test-quality.md
  - knowledge/playwright-cli.md
---

# Test Design Progress — System Level

## Step 1: Mode Detection

- **Mode:** System-Level (explicit user intent: "c system-level")
- **Prerequisites:**
  - Requirements: `_bmad-output/specs/spec-tracker-app/SPEC.md` (+ `tracker-core.md`, `finance-rules.md`, `deferred-scope.md`) — used in place of a PRD
  - Architecture/decisions: `_bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md` (+ reviews)
  - Supplementary: `epics.md`, UX `DESIGN.md` / `EXPERIENCE.md`, brief
- **Existing checkpoint:** none (fresh run)

## Step 2: Context Loaded

- **Config:** tea_use_playwright_utils=true, tea_use_pactjs_utils=true, tea_pact_mcp=mcp, tea_browser_automation=auto, test_stack_type=auto
- **Detected stack:** `mobile` (Expo SDK 58 / React Native, per architecture; repo has no source code yet) + backend component (`survey-worker/`, Cloudflare Workers + D1). Greenfield: no existing tests.
- **Contract testing:** not relevant by repository facts (no Pact deps/config) — Pact fragments not loaded.
- **Knowledge loaded:** adr-quality-readiness-checklist, nfr-criteria, test-levels-framework, risk-governance, test-quality, playwright-cli (auto flag; low relevance — no web surface).

### Extracted
- **Tech stack:** Expo 58 managed + EAS, RN 0.88, React 19.3, TS 6, expo-router, expo-sqlite + drizzle (useLiveQuery, useMigrations), zustand, i18next, gifted-charts, jest-expo; worker on Cloudflare Workers + D1 (wrangler).
- **Integration points:** SQLite (on-device, only persistence), survey worker `POST /v1/vote` / `GET /v1/results` (only network), EAS Build/Submit, Play/App Store, OS backup settings, Cloudflare Pages (privacy policy).
- **NFRs with thresholds:** cold start < 1 s (low-end Android release build); entry ≤ 3 taps; week backfill < 5 min; zero data egress except vote; OS backup disabled; vi/en parity; MAX_AMOUNT_MINOR 12 digits, NOTE_MAX_CHARS 100, comment ≤ 200.
- **Missing thresholds / open questions:** reference "low-end Android" device undefined; no mobile E2E/UI automation tool chosen (jest-expo only; store smoke test is manual); no data-volume target for live-query / feed / overview performance; no worker rate-limit or abuse threshold (explicitly deferred); epics.md still lists `src/platform/lock` (contradicts AD-13).

## Step 3: Testability & Risk Assessment

### 🚨 Testability Concerns
- **TC-1 Clock seam (ACTIONABLE):** AD-7 makes `calendar.today()` the sole source of today and adds `onDayChange`, but no test seam is defined. Needed: an injectable clock in `core/domain/calendar` (fixed today, timezone, simulated midnight/foreground-on-new-day).
- **TC-2 SQLite in tests (ACTIONABLE):** expo-sqlite is native and does not run under jest in Node. Commands, repositories, `runInTransaction`, migrations and `ensureSeeded` need `platform/db` to accept a Node SQLite driver (e.g. better-sqlite3 / drizzle node driver) running the same `drizzle/` migrations.
- **TC-3 No mobile E2E tool (ACTIONABLE):** Only jest-expo is named. The 3-tap entry (FR2), sticky date (FR3), backfill (FR4) and store smoke test (Story 6.2/6.3) are manual. Recommend Maestro flows on development/preview builds.
- **TC-4 Migration fixtures (ACTIONABLE):** AD-19 upgrade test "from every released schema" needs a fixture DB captured per release; process not defined.
- **TC-5 Runtime egress proof (ACTIONABLE):** AD-11 enforces egress statically (ESLint, deps allowlist). No runtime verification (network capture on a preview build during a full smoke run).
- **TC-6 Backup-exclusion check method (ACTIONABLE):** AD-20 says "verified on a preview build" without a method (Android: manifest/`bmgr`; iOS: read `NSURLIsExcludedFromBackupKey` via a debug-only check).
- **TC-7 Cold-start measurement (ACTIONABLE):** NFR2 threshold is set, but the reference device and measurement method are UNKNOWN.
- **TC-8 Live-query reactivity (FYI):** `useLiveQuery` refresh depends on query-builder usage (AD-14); only provable in an integration or E2E test.

### ✅ Testability Strengths
- Pure `domain/` layer (AD-2) — money, dates and derived figures are unit-testable with no mocks.
- Commands return `{ok, value} | {ok:false, code}` with namespaced codes — deterministic negative-path assertions.
- No stored balances (AD-6) — every figure is recomputable from seeded rows; seeding = calling real commands (`completeSetup`, `logEntry`, …).
- Single network port (`platform/net`) — trivially mockable; worker is standalone (Miniflare / local D1).
- Client-generated UUIDv7 + tombstones — no hidden server state; isolated test DBs per test.
- CI gates already specified: lint boundaries, deps allowlist, vi/en parity, `drizzle-kit check`.

### ASRs
| ID | Requirement | Source | Status |
|---|---|---|---|
| ASR-1 | Balances/figures derived from live rows, never stored | AD-6 | ACTIONABLE |
| ASR-2 | Transfers never create `entry` | AD-4 | ACTIONABLE |
| ASR-3 | Money as INTEGER minor units, one `parseMoney` | AD-5 | ACTIONABLE |
| ASR-4 | Local-date `occurred_on`, single `today()`, Monday weeks | AD-7 | ACTIONABLE |
| ASR-5 | One transaction per command | AD-16 | ACTIONABLE |
| ASR-6 | Backup copy + blocking screen on failed migration; additive-only | AD-19 | ACTIONABLE |
| ASR-7 | Only `src/survey` via `platform/net` does network I/O; payload `{surveyId, choice, comment?}` | AD-11 | ACTIONABLE |
| ASR-8 | OS backup disabled on both platforms | AD-20 | ACTIONABLE |
| ASR-9 | Cold start < 1 s, no network on cold path | AD-14 | ACTIONABLE |
| ASR-10 | New primitive tracker without finance change | AD-3, CAP-8 | ACTIONABLE |
| ASR-11 | Finance tracker private + privacy_locked | AD-15 | FYI |
| ASR-12 | Expo managed, no committed native dirs | AD-1 | FYI |

### Risk Register
| ID | Cat | Risk (grounding) | P | I | Score | Mitigation | Owner | When |
|---|---|---|---|---|---|---|---|---|
| R-01 | DATA | Wallet balance / Money left wrong across opening balance, transfers, tombstones, archive and start_date rules ("Each wallet balance = opening balance + its entries + transfers in − transfers out", CAP-4; AD-6) | 2 | 3 | **6** | Table-driven unit tests on finance domain; integration tests via commands; property test total = Σ wallets | Dev | Epic 1, 3 |
| R-02 | DATA | Failed migration destroys the only copy of user data ("a failed upgrade destroying the only copy", AD-19; no backup NFR13) | 2 | 3 | **6** | CI upgrade test from per-release fixtures; test `.bak` copy + blocking screen via fault injection | Dev | Story 1.2, each release |
| R-03 | SEC | Data leaves device beyond vote, or comment sent without consent ("No financial, usage, analytics or crash data leaves the device", SPEC; AD-11) | 2 | 3 | **6** | Lint + allowlist gates; unit tests on payload builder (tick/no-tick); network capture on preview build | Dev | Story 1.1, 5.2, release |
| R-04 | SEC | OS backup copies finance DB off device (AD-20 "Prevents: Android Auto Backup and iCloud copying") | 2 | 3 | **6** | Config assertion test on app config; per-release device check (TC-6) | Dev | Story 1.2, 6.1 |
| R-05 | DATA | Entries bucketed on wrong day/month (UTC vs local, midnight rollover) ("backfills landing on the wrong day or month", AD-7) | 2 | 3 | **6** | Injectable clock (TC-1); unit tests at TZ boundaries (UTC+7 before 07:00, month/year edges, Monday weeks) | Dev | Story 1.6, 2.1 |
| R-06 | DATA | Amount mis-parsed (exponent 0 vs 2, 12-digit limit, display string parsing) ("Prevents: float drift … two input surfaces parsing … differently", AD-5) | 2 | 3 | **6** | Exhaustive unit tests on numpad reducer + `parseMoney` per currency; reject ≤0 and > MAX | Dev | Story 1.3, 1.5 |
| R-07 | OPS | No automated UI regression for core flows; store smoke test manual (Story 6.2 "passes a smoke test"; jest-expo only) | 3 | 2 | **6** | Maestro flows for setup/log/backfill/transfer/overview/vote on preview build (TC-3) | Dev/QA | Before Epic 2 |
| R-08 | PERF | Home interactive > 1 s on low-end Android (NFR2; AD-14) | 2 | 2 | 4 | Define reference device; scripted cold-start measurement per release; lazy chart import check | Dev | Story 1.7, 6.1 |
| R-09 | BUS | Sticky date writes the wrong date (writers list, edit mode isolation, reset on day change) (AD-7) | 2 | 2 | 4 | Unit tests on sticky-date store transitions; E2E 5-entries-one-date flow | Dev | Story 1.6 |
| R-10 | DATA | Delete/restore/archive rules violated (restore into archived wallet, delete referenced category, `other` archived) (AD-10, AD-17) | 2 | 2 | 4 | Integration tests per command rejection code | Dev | Story 1.8, 3.4, 4.4 |
| R-11 | TECH | Core becomes finance-shaped, breaking CAP-8 (AD-3 "Prevents: a finance-shaped core") | 2 | 2 | 4 | Integration test defines a Duration tracker on core; lint import matrix | Dev | Story 1.2 |
| R-12 | DATA | Home figures stale after writes (live query misses a table) (AD-14 `useHomeData`) | 2 | 2 | 4 | Integration/E2E: write via each command → Home figures update | Dev | Story 1.7 |
| R-13 | SEC | Worker persists IP/logs, accepts invalid bodies, or leaks results without secret (AD-11 worker rules, Story 5.1) | 2 | 2 | 4 | Worker integration tests (Miniflare): 204/4xx/401 matrix; wrangler config assertion | Dev | Story 5.1 |
| R-14 | DATA | Partial write (entry without fin_entry) (AD-16) | 1 | 3 | 3 | Fault-injection integration test inside `runInTransaction` | Dev | Story 1.5 |
| R-15 | BUS | Transfer counted as income/spending (AD-4) | 1 | 3 | 3 | Unit + integration test: transfer leaves totals/spent unchanged | Dev | Story 3.3 |
| R-16 | OPS | Store privacy labels/policy mismatch actual collection → rejection (NFR12) | 1 | 3 | 3 | Release checklist cross-check vs egress capture (R-03) | Founder | Story 6.2/6.3 |
| R-17 | BUS | Category uniqueness across locales / `other` fallback wrong (AD-10) | 2 | 1 | 2 | Unit tests on domain uniqueness check | Dev | Story 1.9, 4.4 |
| R-18 | BUS | Missing vi/en translations or wrong compact formats (AD-12) | 1 | 2 | 2 | CI parity check; pinned format snapshots per locale | Dev | Story 1.3 |
| R-19 | TECH | Docs drift: epics.md lists `src/platform/lock` despite AD-13 removing app lock | 2 | 1 | 2 | Fix epics.md before Story 1.1 | PM/Founder | Now |

**High risks (≥6):** R-01…R-07 (7). **Critical (9):** none.

### NFR Planning
| Category | Threshold | Status | Planned evidence |
|---|---|---|---|
| Privacy/Security (egress) | Only vote + consented comment leaves device | Defined | ESLint, deps allowlist CI, payload unit tests, preview-build network capture |
| Privacy (backup) | allowBackup=false; iOS exclusion | Defined | Config test + device check per release |
| Performance (cold start) | < 1 s Home interactive | Defined; device **UNKNOWN** | Scripted measurement on reference device |
| Performance (data volume) | — | **UNKNOWN** (no target for rows / years of data) | Seeded large-DB benchmark once defined |
| Usability speed | ≤ 3 taps; week backfill < 5 min | Defined | Maestro tap-count flow; timed manual backfill session |
| Reliability (upgrade) | No data loss on migration | Defined | CI upgrade test + fault injection |
| Reliability (offline) | All features offline; survey shows retry | Defined | Integration tests with `platform/net` failing; airplane-mode E2E |
| Maintainability | Every money/date/derived domain function unit-tested | Defined; coverage % **UNKNOWN** | jest coverage report, lint boundaries |
| Worker abuse / rate limit | — | **Deferred** by spine | none in v1 |
| Compliance (stores) | Privacy policy + labels match | Defined | Release checklist |

### Summary
Highest priority: data correctness of money figures (R-01, R-05, R-06), irreversible data loss on migration (R-02), privacy guarantees (R-03, R-04), and the absence of automated UI coverage (R-07). Blocking testability items before implementation: TC-1 clock seam, TC-2 Node SQLite driver, TC-3 Maestro decision.

## Step 4: Coverage Plan

Test levels: **UNIT** (jest-expo, pure domain), **INT** (commands + repositories on Node SQLite with real migrations), **COMP** (RN Testing Library), **API** (survey worker on Miniflare/local D1), **E2E** (Maestro on preview build), **CI** (static gates), **REL** (per-release device check). Full matrix is in `test-design-qa.md`.

Counts: P0 = 18, P1 = 21, P2 = 7, P3 = 2 (48 scenarios). Every risk R-01…R-18 has ≥ 1 row; R-19 is a doc fix (no test).

Execution: PR = lint/type/CI gates + UNIT + INT + COMP + API (target < 10 min); Nightly = Maestro E2E on Android emulator; Per-release = cold start, backup checks, network capture, upgrade test from all fixtures, store-label cross-check.

Estimates: P0 ~30–45 h, P1 ~25–40 h, P2 ~6–12 h, P3 ~1–3 h, test infra (TC-1…TC-7) ~15–25 h → total ~77–125 h, spread across Epics 1–6.

Gates: P0 100 %; P1 ≥ 95 %; high risks R-01…R-07 mitigated before store release; coverage ≥ 90 % lines on `core/domain` + `finance/domain`, ≥ 80 % overall; NFR evidence identified for every category.

## Step 5: Outputs Generated

- **Execution mode:** sequential (auto; subagents not requested by user)
- **Outputs:**
  - `_bmad-output/test-artifacts/test-design-architecture.md`
  - `_bmad-output/test-artifacts/test-design-qa.md`
  - `_bmad-output/test-artifacts/test-design/tracker-app-handoff.md`
- **Validation:** 48 scenarios (18/21/7/2); every referenced test ID exists; risks R-01…R-18 each linked to ≥ 1 coverage row; R-19 is a doc fix. No browser sessions opened. Architecture doc is 240 lines (target 150–200), kept for the per-risk mitigation plans.
- **Deviations from template (justified by stack):** execution tiers use jest-expo + Playwright API (PR), Maestro (nightly), device checks (per release) instead of Playwright/k6/chaos; no k6 because no server load profile is in scope.
- **Open assumptions:** Maestro as E2E tool; reference Android device; coverage % (≥ 90 % domain / ≥ 80 % overall) pending founder approval; data-volume target UNKNOWN.
- **Completed:** 2026-11-30
