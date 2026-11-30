---
title: 'TEA Test Design → BMAD Handoff Document'
version: '1.0'
workflowType: 'testarch-test-design-handoff'
inputDocuments:
  - _bmad-output/test-artifacts/test-design-architecture.md
  - _bmad-output/test-artifacts/test-design-qa.md
  - _bmad-output/planning-artifacts/epics.md
sourceWorkflow: 'testarch-test-design'
generatedBy: 'TEA Master Test Architect'
generatedAt: '2026-11-30'
projectName: 'tracker-app'
---

# TEA → BMAD Integration Handoff

## Purpose

Carries the system-level test design into the existing epics and stories (`epics.md` is already final). Use it to add acceptance criteria and quality gates to stories before ATDD and implementation.

## TEA Artifacts Inventory

| Artifact | Path | BMAD Integration Point |
|---|---|---|
| Test Design: Architecture | `_bmad-output/test-artifacts/test-design-architecture.md` | Blockers TC-1…TC-7, risk register, mitigation plans |
| Test Design: QA | `_bmad-output/test-artifacts/test-design-qa.md` | P0–P3 scenarios, execution strategy, entry and exit criteria |
| Risk Assessment | Embedded in the architecture doc | Epic risk classification, story priority |
| Coverage Strategy | Embedded in the QA doc | Story test requirements |

## Epic-Level Integration Guidance

### Risk References

| Epic | Risks to carry as epic quality gates |
|---|---|
| Epic 1 | R-01, R-02, R-03, R-04, R-05, R-06 (all high), R-11, R-14 |
| Epic 2 | R-05, R-07 (Maestro must exist before this epic), R-09 |
| Epic 3 | R-01, R-10, R-15 |
| Epic 4 | R-01, R-17 |
| Epic 5 | R-03, R-13 |
| Epic 6 | R-02 (fixture), R-03 / R-04 / R-08 / R-16 release checks |

### Quality Gates

- **Every epic:** all P0 rows linked to the epic pass; P1 ≥ 95%; domain coverage ≥ 90%.
- **Epic 1 exit:** TC-1 and TC-2 merged; P0-001…P0-015 and P0-017 green in the PR pipeline.
- **Epic 2 entry:** TC-3 (Maestro, `testID`s) in place; P1-017 green.
- **Epic 6 exit:** P0-016, P0-018, P1-020 and P1-021 recorded under `release/<version>/`.

## Story-Level Integration Guidance

### P0/P1 Test Scenarios → Story Acceptance Criteria

| Story | Add or confirm these ACs |
|---|---|
| 1.1 | P0-015 (gates proven to fail on known-bad fixtures), P1-003 |
| 1.2 | P0-001, P0-002, P0-017, P1-001, P1-002, P1-005; **add AC:** `platform/db` runs under a Node driver (TC-2) |
| 1.3 | P0-003, P0-004 |
| 1.4 | P1-004 |
| 1.5 | P0-005, P0-006, P1-017 |
| 1.6 | P0-012, P0-013, P1-006, P1-019; **add AC:** injectable clock (TC-1) |
| 1.7 | P0-007, P0-008, P0-009, P1-011 |
| 1.8 | P1-007, P1-008 |
| 2.1 / 2.2 | P1-012; part of P1-018 |
| 3.2 | P1-010 |
| 3.3 | P0-010 |
| 3.4 | P0-011, P1-009 |
| 4.1 / 4.2 | P1-013, P1-014 |
| 5.1 | P1-016 |
| 5.2 | P0-014, P1-015 |
| 6.1 | P0-016, P0-018, P1-020; **add AC:** capture a fixture DB per release (TC-4) |
| 6.2 / 6.3 | P1-018 as the smoke test, P1-021 |

### testID Requirements (React Native)

Required for the Maestro flows: `home.add`, `home.moneyLeft`, `home.spentMonth`, `entry.numpad.<key>`, `entry.category.<key>`, `entry.dateChip.<today|yesterday|dayBefore|calendar>`, `entry.save`, `calendar.day.<YYYY-MM-DD>`, `transfer.save`, `vote.option.<id>`, `vote.consent`, `vote.submit`.

## Risk-to-Story Mapping

| Risk ID | Category | P×I | Recommended Story/Epic | Test Level |
|---|---|---|---|---|
| R-01 | DATA | 2×3=6 | 1.7, 3.2, 3.4, 4.1 | UNIT, INT |
| R-02 | DATA | 2×3=6 | 1.2, 6.1 | INT |
| R-03 | SEC | 2×3=6 | 1.1, 5.2, 6.1 | CI, UNIT, COMP, REL |
| R-04 | SEC | 2×3=6 | 1.2, 6.1 | UNIT, REL |
| R-05 | DATA | 2×3=6 | 1.6, 2.1 | UNIT |
| R-06 | DATA | 2×3=6 | 1.3, 1.5 | UNIT, INT |
| R-07 | OPS | 3×2=6 | Before Epic 2; 6.2/6.3 | E2E |
| R-08 | PERF | 2×2=4 | 1.7, 6.1 | REL, CI |
| R-09 | BUS | 2×2=4 | 1.6 | UNIT, E2E |
| R-10 | DATA | 2×2=4 | 1.8, 3.4, 4.4 | INT |
| R-11 | TECH | 2×2=4 | 1.2 | INT, CI |
| R-12 | DATA | 2×2=4 | 1.7 | E2E |
| R-13 | SEC | 2×2=4 | 5.1 | API |
| R-14 | DATA | 1×3=3 | 1.5 | INT |
| R-15 | BUS | 1×3=3 | 3.3 | INT |
| R-16 | OPS | 1×3=3 | 6.2, 6.3 | REL |
| R-17 | BUS | 2×1=2 | 1.9, 4.4 | UNIT |
| R-18 | BUS | 1×2=2 | 1.3 | UNIT, CI |
| R-19 | TECH | 2×1=2 | epics.md fix | None |

## Recommended BMAD → TEA Workflow Sequence

1. **TEA Test Design** (`TD`): produces this handoff (done)
2. **BMAD stories**: fold the ACs above into `epics.md` and the story files (epics already exist, so edit rather than regenerate)
3. **TEA Framework / CI** (`TF`, `CI`): jest-expo, Node DB driver, Maestro, the PR and nightly pipeline
4. **TEA ATDD** (`AT`): failing acceptance tests per story, P0 first
5. **BMAD Implementation**: story by story
6. **TEA Automate** (`TA`) → **TEA Trace** (`TR`): fill gaps, then check coverage before release

## Phase Transition Quality Gates

| From Phase | To Phase | Gate Criteria |
|---|---|---|
| Test Design | Epic/Story update | All 7 high risks have a mitigation and owner (done); blockers TC-1…TC-3 accepted |
| Epic/Story update | ATDD | Stories carry the P0/P1 ACs listed above |
| ATDD | Implementation | Failing acceptance tests exist for every P0/P1 row in the story |
| Implementation | Test Automation | All acceptance tests pass |
| Test Automation | Release | Trace shows 100% P0 and ≥ 95% P1 covered and passing; release evidence recorded |
