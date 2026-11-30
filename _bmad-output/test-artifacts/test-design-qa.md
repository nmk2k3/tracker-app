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
  - _bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/epics.md
  - knowledge/risk-governance.md
  - knowledge/test-levels-framework.md
  - knowledge/test-priorities-matrix.md
  - knowledge/nfr-criteria.md
  - knowledge/test-quality.md
  - knowledge/adr-quality-readiness-checklist.md
---

# Test Design for QA: Trabit v1

**Purpose:** The test recipe for Trabit v1: what to test, at which level, in which order, and what testing needs from engineering first.

**Date:** 2026-11-30
**Author:** nmk (with TEA Master Test Architect)
**Status:** Draft
**Project:** tracker-app (Trabit v1)

**Related:** [test-design-architecture.md](test-design-architecture.md) covers blockers (TC-1…TC-7), the full risk register and mitigation plans.

---

## Executive Summary

**Scope:** The offline Expo app (Epics 1–5) and the survey worker, plus the release checks (Epic 6). The solo developer owns all tests; there is no separate QA role.

**Risk summary:**

- Total risks: 19 (7 high-priority with score ≥ 6, 6 medium, 6 low)
- Critical categories: **DATA** (R-01, R-02, R-05, R-06) and **SEC/privacy** (R-03, R-04)

**Coverage summary:**

- P0: 18 (data integrity, migration safety, privacy)
- P1: 21 (core flows, rejection rules, E2E journeys)
- P2: 7 (secondary rules, formatting, timed sessions)
- P3: 2 (input-length boundaries)
- **Total:** 48 scenarios, ~1.5–2.5 weeks of test work, plus ~2–3 days of test infrastructure

---

## Not in Scope

| Item | Reasoning | Mitigation |
|---|---|---|
| Non-finance tracker UI, goals and budgets, spike detection, backup and export | Deferred (SPEC non-goals, `deferred-scope.md`) | CAP-8 extensibility is still checked by P1-002 |
| App lock / privacy cover | Cut by AD-13 | P0-015 asserts the lock dependencies are absent |
| Worker load, rate limiting, abuse | Deferred by the spine; low stakes | Revisit if vote counts look manipulated |
| Multi-device sync, DR, failover | No sync in v1; the SPEC accepts data loss when a phone is lost | P0-001 / P0-002 protect the on-device copy |
| Bank sync, SMS, notifications | SPEC non-goal | None needed |

---

## Dependencies & Test Blockers

### Architecture Dependencies (Pre-Implementation)

1. **TC-1: Injectable clock.** Dev, before Story 1.6. Needed by P0-012, P0-013, P1-006 and P1-012.
2. **TC-2: `platform/db` on a Node SQLite driver with the real migrations.** Dev, Story 1.2. Every INT row depends on it.
3. **TC-3: Maestro adopted, and `testID`s on the entry sheet, numpad, date chips, day cells and Home figures.** Founder, before Epic 2. Every E2E row depends on it.
4. **TC-4: Fixture DB captured per release.** Dev, Story 6.1. Needed by P0-001.

### Test Infrastructure Setup

1. **Data builders (the app has no HTTP API; seeding goes through the real commands)**
   - `givenSetup({currency})`: calls `completeSetup`
   - `givenWallet({opening, startDate, type})`, `givenEntry({amount, categoryKey, occurredOn})`, `givenTransfer(...)`
   - Random but valid amounts and names from faker; dates come from the injected clock, never from the wall clock.
   - Each INT test gets a fresh in-memory DB, which keeps tests parallel-safe with no cleanup step.
2. **Environments**
   - Local and CI: jest-expo (UNIT, COMP, INT); `wrangler dev` with a local D1 for the worker API tests.
   - Nightly: Maestro on an Android emulator against a `preview` build pointed at the preview worker.
   - Release: a physical low-end Android device (model TBD, TC-7) and an iOS device or TestFlight build.

**Worker API example (playwright-utils):**

```typescript
import { test } from '@seontechnologies/playwright-utils/api-request/fixtures';
import { expect } from '@playwright/test';
import { faker } from '@faker-js/faker';

test('@P1 @API vote with unknown choice is rejected and stores nothing', async ({ apiRequest }) => {
  const { status } = await apiRequest({
    method: 'POST',
    path: '/v1/vote',
    body: { surveyId: 'next-tracker-1', choice: `bogus-${faker.string.alpha(6)}` },
  });

  expect(status).toBe(400);
});
```

---

## Risk Assessment

### High-Priority Risks (Score ≥ 6)

| Risk ID | Category | Description | Score | Test Coverage |
|---|---|---|---|---|
| **R-01** | DATA | Derived balances wrong | **6** | P0-007…P0-011, P1-010, P1-011, P1-013, P1-014 |
| **R-02** | DATA | Migration data loss | **6** | P0-001, P0-002 |
| **R-03** | SEC | Egress beyond the vote or without consent | **6** | P0-014…P0-016, P1-015 |
| **R-04** | SEC | OS backup copies the DB | **6** | P0-017, P0-018 |
| **R-05** | DATA | Wrong-day bucketing | **6** | P0-012, P0-013, P1-012 |
| **R-06** | DATA | Amount mis-parsed | **6** | P0-003, P0-004, P0-006 |
| **R-07** | OPS | No UI regression automation | **6** | P1-017, P1-018, P2-007 |

### Medium/Low-Priority Risks

| Risk ID | Category | Description | Score | Test Coverage |
|---|---|---|---|---|
| R-08 | PERF | Cold start > 1 s | 4 | P1-020, P2-004 |
| R-09 | BUS | Sticky date wrong | 4 | P1-006, P1-019 |
| R-10 | DATA | Delete, restore or archive rules | 4 | P1-007, P1-008, P1-009 |
| R-11 | TECH | Finance-shaped core | 4 | P1-001, P1-002, P1-003 |
| R-12 | DATA | Stale live queries | 4 | P1-018 |
| R-13 | SEC | Worker privacy or validation | 4 | P1-016, P2-006 |
| R-14 | DATA | Partial write | 3 | P0-005 |
| R-15 | BUS | Transfer counted as income or spending | 3 | P0-010 |
| R-16 | OPS | Store label mismatch | 3 | P1-021 |
| R-17 | BUS | Category uniqueness / `other` fallback | 2 | P2-002 |
| R-18 | BUS | i18n parity / compact formats | 2 | P0-015 (parity gate), P2-003 |
| R-19 | TECH | epics.md lists `platform/lock` | 2 | No test; fix the document |

---

## NFR Test Coverage Plan

| NFR Category | Requirement / Threshold | Planned Validation | Tool / Level | Evidence Artifact | Priority |
|---|---|---|---|---|---|
| Security / privacy | Only `POST /v1/vote` leaves the device | Lint and allowlist gates; payload builder; network capture during the smoke run | CI, UNIT, REL | CI lint log; `release/<ver>/network-capture.txt` | P0 |
| Security / privacy | OS backup off | Config assertion; device check | UNIT, REL | jest report; `release/<ver>/backup-check.md` | P0 |
| Security (worker) | No IP or logs; results need the bearer secret | API matrix; wrangler config check | API, CI | Playwright report | P1 |
| Performance | Home interactive < 1 s, low-end Android release build | Scripted cold start, median of 5 runs | REL | `release/<ver>/cold-start.md` | P1 |
| Reliability | No data loss on upgrade | Upgrade from every fixture; fault-injected migration | INT | jest report | P0 |
| Reliability | Offline-first | Smoke flow in airplane mode (vote expects the error state) | E2E | Maestro report | P1 |
| Maintainability | Domain functions unit-tested; boundaries enforced | Coverage report; import-matrix lint | CI | `coverage/` summary | P1 |
| Usability speed | ≤ 3 taps; week backfill < 5 min | Tap-count flow; timed session | E2E, manual | Maestro report; session note | P1 / P2 |

**Missing thresholds:** the reference Android device model (TC-7), the data-volume target for query performance, and the coverage percentage (proposed ≥ 90% domain, ≥ 80% overall; needs founder approval). Final status belongs to `nfr-assess`.

---

## Entry Criteria

- [ ] TC-1 and TC-2 merged (before any INT test), TC-3 decided (before Epic 2 E2E)
- [ ] CI runs lint, types, jest and the worker tests on every PR (Story 1.1)
- [ ] Data builders available on top of the real commands
- [ ] A `preview` build installable on an emulator, pointed at the preview worker
- [ ] R-19 doc drift fixed

## Exit Criteria

- [ ] All P0 tests pass (100%)
- [ ] P1 pass rate ≥ 95%; any failure triaged and accepted in writing
- [ ] No open data-integrity or privacy bugs
- [ ] Coverage ≥ 90% lines on `core/domain` and `finance/domain`; ≥ 80% overall
- [ ] All seven high risks (R-01…R-07) have their mitigations in place and verified
- [ ] Release evidence recorded: cold start, backup check, network capture, upgrade test

---

## Test Coverage Plan

**Note:** P0/P1/P2/P3 means priority and risk level, not when a test runs. Execution timing is in the Execution Strategy section.

Levels: **UNIT** jest pure domain · **INT** commands on Node SQLite · **COMP** RN Testing Library · **API** worker · **E2E** Maestro · **CI** static gate · **REL** per-release device check.

### P0 (Critical)

**Criteria:** critical business, security, data-integrity or compliance impact with no safe workaround.

| Test ID | Requirement | Test Level | Risk Link | Notes |
|---|---|---|---|---|
| **P0-001** | Upgrading from every released-schema fixture keeps all rows and figures | INT | R-02 | Story 1.2; fixtures from TC-4 |
| **P0-002** | A failing migration leaves `trabit.db.bak` equal to the pre-migration file and shows the blocking retry screen; no route renders | INT | R-02 | Fault-inject a broken migration |
| **P0-003** | `parseMoney` handles exponent 0 (VND) and 2 (USD); rejects 0 and anything over `MAX_AMOUNT_MINOR`; never parses display strings | UNIT | R-06 | Table-driven |
| **P0-004** | Numpad reducer: decimal separator, backspace, leading zeros, fraction-length cap per exponent | UNIT | R-06 | Shared by entry, transfer, wallet and setup |
| **P0-005** | `logEntry` writes `entry` and `fin_entry` in one transaction; a forced repository failure leaves neither | INT | R-14 | AD-16 |
| **P0-006** | `logEntry` rejects a future date, a date before the wallet's `start_date`, an archived wallet, and an amount ≤ 0 or > max, each with its code | INT | R-01, R-05, R-06 | One case per code |
| **P0-007** | Wallet balance = opening + income − expense + transfers in − transfers out; tombstoned rows excluded | UNIT | R-01 | Table-driven, mixed rows |
| **P0-008** | Money left = Σ balances of non-deleted wallets (archived count as 0) and equals the Wallets total | UNIT | R-01 | Same function (AD-6) |
| **P0-009** | Spent this month = expense entries in the local month only; income and transfers excluded | UNIT | R-01 | Includes user-created categories |
| **P0-010** | A transfer changes both wallets, leaves Money left unchanged, appears in no income or spending figure, creates no `entry` row, and rejects from == to | INT | R-15 | AD-4 |
| **P0-011** | Archive is allowed only at balance 0; every command that would change an archived wallet returns `finance.walletArchived` | INT | R-01 | Entry and transfer create, edit, delete and restore; opening-balance edit |
| **P0-012** | `calendar.today()` returns the local date at UTC+7 between 00:00 and 06:59 and at UTC−X late evening | UNIT | R-05 | Injected clock (TC-1) |
| **P0-013** | Month and week bucketing at month, year and leap-day edges; weeks start Monday | UNIT | R-05 | Used by the grid and the overview |
| **P0-014** | Vote payload is `{surveyId, choice}`, plus `comment` only when consent is ticked; untick discards the text; no other key ever | UNIT | R-03 | Snapshot of the exact body |
| **P0-015** | CI gates: `fetch`/XHR outside `platform/net` fails lint; banned packages (analytics, crash, `expo-updates`, `expo-local-authentication`, `expo-screen-capture`) fail the allowlist; vi/en key parity | CI | R-03, R-18 | Story 1.1; include a known-bad fixture so the gate is proven to fail |
| **P0-016** | During the full smoke run on a preview build, the only outbound request is `POST /v1/vote` | REL | R-03 | Proxy capture (TC-5) |
| **P0-017** | App config has `android.allowBackup: false`; the iOS startup routine sets the backup exclusion on the SQLite directory before the DB opens | UNIT | R-04 | Mock the file system |
| **P0-018** | Device check: Android merged manifest has `allowBackup=false`; iOS directory attribute is set | REL | R-04 | TC-6, every release |

**Total P0:** 18

### P1 (High)

**Criteria:** core, frequent or complex behavior with material user reach and a limited workaround.

| Test ID | Requirement | Test Level | Risk Link | Notes |
|---|---|---|---|---|
| **P1-001** | `ensureSeeded` run twice → one finance tracker (private, locked), default categories including `other`, no wallets | INT | R-11 | AD-15, AD-18 |
| **P1-002** | Define a Duration tracker through the core with no finance table touched and no finance code changed | INT | R-11 | CAP-8 |
| **P1-003** | Import-matrix lint: a cross-module import or React in `domain/` fails | CI | R-11 | Known-bad fixture |
| **P1-004** | `completeSetup` writes language, currency, the cash wallet, `installedOn` and `setupDoneAt` atomically; nothing persists when it is aborted | INT | R-01 | AD-18 |
| **P1-005** | Changing the privacy of a locked tracker is rejected | INT | R-11 | AD-15 |
| **P1-006** | Sticky date: each listed writer sets it; edit mode never reads or writes it; it resets on cold start and on `onDayChange` | UNIT | R-09 | Zustand store and injected clock |
| **P1-007** | An edit re-derives `kind` and `subject_key` from the category; a missing `categoryId` leaves it unchanged | INT | R-10 | AD-10, AD-17 |
| **P1-008** | Delete then restore keeps the same id and re-validates; restore is rejected into an archived wallet or before `start_date` | INT | R-10 | AD-17 |
| **P1-009** | Deleting a wallet or category is allowed only when no row (live or deleted) references it, otherwise archive only; `other` can't be archived or deleted | INT | R-10 | AD-10 |
| **P1-010** | `updateWallet` rejects a `start_date` after the earliest entry or transfer (`finance.startAfterEntries`) | INT | R-01 | |
| **P1-011** | `groupByDay`: the day total counts expenses only, across all entries of the day; the Home window is the last 7 logged days | UNIT | R-01 | AD-21 |
| **P1-012** | Unlogged days are only those inside the trackable range with no entry or transfer | UNIT | R-05 | CAP-3 |
| **P1-013** | The month overview's income vs spending matches the entries; a user-created income category counts as income | INT | R-01, R-15 | CAP-6, CAP-7 |
| **P1-014** | Spending ranking by category sums to Spent this month | INT | R-01 | |
| **P1-015** | Vote form: the consent box appears unticked only for "Khác" with text; offline or 4xx/5xx shows retry and keeps the choice, with no background retry; 204 stores `voted` and `choice` | COMP | R-03 | `platform/net` mocked |
| **P1-016** | Worker: a valid vote → 204 and counted; bad body, unknown choice or comment > 200 → 4xx with nothing stored; `GET /v1/results` without the secret → 401 | API | R-13 | Playwright API on `wrangler dev` |
| **P1-017** | From Home with a category and date preset, an entry saves in 3 taps (add, category, save) | E2E | R-07 | FR2 |
| **P1-018** | Smoke: setup → log → backfill an empty day → transfer → overview → vote (error offline); Home figures update after every write | E2E | R-07, R-12 | Also the store-track gate |
| **P1-019** | 5 entries on one past date need a single date selection | E2E | R-09 | FR3 |
| **P1-020** | Home interactive < 1 s on the reference device (release build) | REL | R-08 | Median of 5 cold starts |
| **P1-021** | Store privacy labels and the policy match the captured egress (vote = analytics, comment = user content) | REL | R-16 | Checklist against P0-016 |

**Total P1:** 21

### P2 (Medium)

**Criteria:** secondary behavior with narrower user reach and an acceptable workaround.

| Test ID | Requirement | Test Level | Risk Link | Notes |
|---|---|---|---|---|
| **P2-001** | Currency cannot change once any wallet exists | INT | R-06 | |
| **P2-002** | Category names are unique per kind, case-insensitive, against labels in both locales | UNIT | R-17 | |
| **P2-003** | `formatMoney` compact output pinned per locale (`35k`, `1,2tr`); minus is U+2212 | UNIT | R-18 | |
| **P2-004** | Home route bundle does not import the chart library | CI | R-08 | AD-14 |
| **P2-005** | Survey card shows only when install ≥ 14 days, not voted and not dismissed; the survey module imports no finance code | UNIT | R-03 | Story 5.3 |
| **P2-006** | Worker config: observability and logs disabled; stored comment has only `{surveyId, text}` and a day-level date | API | R-13 | |
| **P2-007** | Timed session: backfilling one week (≈ 20 entries) takes < 5 min | Manual | R-07 | NFR14; founder session |

**Total P2:** 7

### P3 (Low)

**Criteria:** rare, cosmetic or experimental behavior with minimal impact and an easy workaround.

| Test ID | Requirement | Test Level | Risk Link | Notes |
|---|---|---|---|---|
| **P3-001** | Comment input stops at 200 characters (Vietnamese diacritics counted correctly) | UNIT | R-03 | |
| **P3-002** | Note input stops at `NOTE_MAX_CHARS` (100); the command rejects longer notes | UNIT | R-06 | |

**Total P3:** 2

---

## Execution Strategy

**Approach:** run everything in PRs unless it needs a device or an emulator. The jest suites and the worker API tests run in parallel and fit in about 10 minutes.

### Every PR (~5–10 min)
- Lint, type-check, allowlist and vi/en parity (CI rows)
- jest-expo: all UNIT, COMP and INT rows (parallel workers, an in-memory DB per test)
- Playwright API tests against `wrangler dev` with a local D1 (worker rows)

### Nightly (~20–40 min)
- Maestro E2E rows on an Android emulator with a preview build. They are deferred from PRs because they need a native build and an emulator.
- No k6: there is no server load profile in scope.

### Per release (manual or scripted, ~1–2 h)
- REL rows: network capture, backup check on both platforms, cold start on the reference device, store-label cross-check
- P0-001 run against the newly captured fixture; P2-007 timed session when entry or calendar UX changed

---

## QA Effort Estimate

The developer writes all tests; these are test-authoring estimates only.

| Priority | Count | Effort Range | Notes |
|---|---|---|---|
| P0 | 18 | ~30–45 h (~1 week) | Fixture capture, fault injection, release scripts |
| P1 | 21 | ~25–40 h (~0.7–1 week) | Includes Maestro flows |
| P2 | 7 | ~6–12 h (~1–1.5 days) | |
| P3 | 2 | ~1–3 h | |
| **Total** | 48 | **~62–100 h (~1.5–2.5 weeks)** | Spread across Epics 1–6 |

**Assumptions:** includes CI wiring and debugging; excludes ongoing maintenance (~10%); excludes the test infrastructure below.

---

## Implementation Planning Handoff

| Work Item | Owner | Target Milestone | Dependencies/Notes |
|---|---|---|---|
| TC-2 `platform/db` Node driver and in-memory test DB | Dev | Story 1.2 | ~0.5–1 day |
| TC-1 clock port and `onDayChange` trigger | Dev | Before Story 1.6 | ~0.5 day |
| Data builders over the real commands | Dev | Story 1.5 | |
| TC-3 Maestro setup, `testID`s, emulator job | Dev | Before Epic 2 | ~1 day |
| TC-4 fixture capture step; TC-5/6/7 release scripts | Dev | Story 6.1 | ~0.5–1 day |
| Fix R-19 (`platform/lock` in epics.md) | Founder | Now | |

## Tooling & Access

| Tool or Service | Purpose | Access Required | Status |
|---|---|---|---|
| Maestro CLI and Android emulator | E2E | Local and CI runner with KVM | Pending (TC-3) |
| Reference low-end Android device | Cold-start check | Physical device | Pending (TC-7) |
| Cloudflare preview worker and D1 | Worker and E2E vote | wrangler login | Pending (Story 5.1) |
| HTTP proxy (e.g. mitmproxy) | Egress capture | Device proxy and CA install on the preview build | Pending (TC-5) |

## Interworking & Regression

| Component | Impact | Regression Scope | Validation |
|---|---|---|---|
| `core/*` | Shared by every tracker | All INT and UNIT tests for core and finance | PR suite |
| `finance/domain` figures | Home, Calendar, Wallets and Overview all read them | P0-007…P0-011, P1-011…P1-014 | PR suite |
| `drizzle/` migrations | Every upgrade | P0-001, P0-002 | PR suite and release fixture |
| `survey-worker/` | Vote flow | P1-016, P2-006, P1-018 | PR and nightly |

---

## Appendix A: Code Examples & Tagging

Tag jest tests in the name (`[P0]`, `[P1]`) and Maestro flows with `tags: [p0, smoke]`.

```typescript
import { test } from '@seontechnologies/playwright-utils/api-request/fixtures';
import { expect } from '@playwright/test';

test('@P1 @API @Security results without bearer secret return 401', async ({ apiRequest }) => {
  const { status } = await apiRequest({ method: 'GET', path: '/v1/results' });
  expect(status).toBe(401);
});
```

```bash
npx jest -t '\[P0\]'                       # P0 unit/integration only
npx playwright test --grep "@P0|@P1"        # worker API
maestro test --include-tags=smoke .maestro/ # nightly smoke
```

## Appendix B: Knowledge Base References

- `risk-governance.md`: P × I scoring and the ≥ 6 mitigation rule
- `test-priorities-matrix.md`: P0–P3 decision tree
- `test-levels-framework.md`: unit vs integration vs E2E selection, duplicate-coverage guard
- `test-quality.md`: no hard waits, self-cleaning, assertions that can fail
- `nfr-criteria.md`, `adr-quality-readiness-checklist.md`: NFR planning

---

**Generated by:** BMad TEA Agent · **Workflow:** `bmad-testarch-test-design` · **Version:** 4.0 (BMad v6)
