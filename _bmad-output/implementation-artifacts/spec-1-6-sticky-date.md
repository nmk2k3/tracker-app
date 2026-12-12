---
title: 'Story 1.6: Date chips and sticky date'
type: 'feature'
created: '2026-12-10'
status: 'done'
baseline_commit: 'b21718812cdf343e0ad066a5b18dff33a64ebeb9'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md'
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Every entry is dated today, so backfilling several purchases for one past day is impossible (FR3, CAP-2).

**Approach:** Give `core/domain/calendar` an injectable time zone, day arithmetic, Monday-start month grids and `onDayChange`. Add a zustand sticky-date store in `finance/ui/sticky-date`. The entry sheet gets a date-chip row (Hôm nay · Hôm qua · Hôm kia · Lịch) and an inline month picker, and saves with the sticky date. Home shows a date-banner while the sticky date is not today.

## Boundaries & Constraints

**Always:**
- AD-7: only `core/domain/calendar` computes today, day offsets and weeks (Monday first); no `toISOString()` for a date. `setTimeZone` takes a UTC-offset function (minutes east of UTC at an instant); the default is the device's.
- `onDayChange(listener) → unsubscribe` fires when `checkDayChange()` sees a new `today()`. A midnight timer runs while there are listeners. A core/app hook calls `checkDayChange()` when AppState turns `active`; the root layout mounts it.
- Store writers: chip or picker selection in create mode, "Về hôm nay", and the reset. Written on selection, not on save. Initial value = `today()` (cold start); it resets on `onDayChange`. Never persisted.
- Any past day is selectable, before a wallet's start date too (AD-6, changed 2026-12-10); only future days are disabled, because `logEntry` rejects them (`dateInFuture`).
- No resize: the date row is a fixed row. The picker replaces the chips + numpad block at its held height (`away()` layering, like the creator); it scrolls if taller.
- DESIGN.md: date-chip selected = ink-primary fill + surface-base text. The four chips share the row equally (edge to edge, fixed widths). "Lịch" shows the picked date (`formatDate` short) when it is not one of the first three. Picker: 7 columns, 36px cells inside 48dp hits, selected in ink fill, disabled in ink-disabled.
- Home shows the sticky date in a day switcher under the title (replaces the UX-DR12 banner, 2026-12-10), formatted through `platform/format`. Every string in vi + en.
- Required testIDs: `entry.date.{today,yesterday,dayBefore,calendar}`, `entry.datePicker`, `entry.datePicker.day.<YYYY-MM-DD>`, `home.day.pill`, `home.day.prev`, `home.day.next`, `home.day.open`, `home.day.today`.
- Visual work goes through Impeccable within DESIGN.md and the user's taste (friendly, no slabs, no big cards, no reflow).

**Never:** edit mode (1.8; nothing reads the store there), day-cell or Day detail writers (Epic 2), transfer sheet (Epic 3), Home figures (1.7), new runtime dependencies, persistence of the sticky date, and changing the wallet start-date rule.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Today at UTC+7, early morning | zone +420, instant 2026-12-09T17:30Z | `today()` = `2026-12-10` | N/A |
| Day offsets | `addDays('2024-03-01', -1)`, `('2026-01-01', -1)`, `('2026-12-31', 1)` | `2024-02-29`, `2025-12-31`, `2027-01-01` | N/A |
| Month grid | Feb 2026, Dec 2026 | rows of 7, Monday first, nulls outside the month | N/A |
| Batch backfill | pick Hôm qua once, save 5 | 5 entries dated yesterday; the store was written once | N/A |
| Midnight while open | clock moves past midnight, timer fires | store resets to the new today; banner hides | N/A |
| Foreground on a new day | AppState → active, new day | `onDayChange` fires once | none on the same day |
| Before wallet start | start = today | every past day selectable; the entry saves | none (AD-6) |
| Future | tomorrow in the picker | disabled; next-month arrow disabled in the current month | command rejects `finance.dateInFuture` |

</frozen-after-approval>

## Code Map

- `src/core/domain/calendar.ts` (+test): add `setTimeZone`, `fixedOffset(min)`, `addDays`, `weekStart` (Monday), `monthWeeks(year, month)`, `onDayChange` and `checkDayChange`; `toLocalDate` uses the zone. Pure TS; a timer via `setTimeout` is allowed.
- `src/core/app/day-watch.ts` (+test): `useDayWatch()` wires RN `AppState` to `checkDayChange`. `app/_layout.tsx` `Routes` calls it. No `src/core/app` file imports RN yet; lint allows it outside `domain/`.
- `src/trackers/finance/app/calendar.ts`: re-export `today`, `addDays`, `monthWeeks`, `onDayChange` (ui/ may not import core).
- `src/trackers/finance/app/queries.ts`: `useEntrySheetData` already exposes `defaultWallet` (with `startDate`). Reuse it, and add a small hook for the banner only if it is needed.
- `src/trackers/finance/ui/sticky-date.ts` (+test): zustand store `{ date, select(date), resetToToday() }`, subscribed at module scope to `onDayChange`.
- `src/trackers/finance/ui/date-chips.tsx`, `date-picker-inline.tsx` (new): reuse `TapTarget`, theme, `Icon` (add `calendar-blank`, `caret-left`, `caret-right` if missing, copied from `@phosphor-icons/core`).
- `src/trackers/finance/ui/entry-sheet.tsx` (+test): `Mode` gains `'date'`; the row goes under the amount. `logEntry({... occurredOn: stickyDate })`. A switch of sides keeps the date.
- `src/trackers/finance/ui/date-banner.tsx` (new) + `app/(tabs)/index.tsx`: the banner under the title.
- `src/platform/format/date.ts` (+test): variants `weekdayShort` ("Thứ Bảy 22/11" / "Sat, Nov 22") and `monthYear`, and weekday initials for the grid header; keys in `locales/{vi,en}.json` under `core.format`.
- `.maestro/sticky-date.yaml`: 5 entries on yesterday with a single selection (P1-019).

## Tasks & Acceptance

**Execution:**
- [x] `src/core/domain/calendar.ts` + tests: zone, arithmetic, grids, `onDayChange` (fake timers) for UTC+7 00:00–06:59, month, year, leap and Monday edges (TC-1, P0-012, P0-013).
- [x] `src/core/app/day-watch.ts` + test, `app/_layout.tsx` mount.
- [x] `src/platform/format/date.ts` + locales + tests.
- [x] `src/trackers/finance/ui/sticky-date.ts` + tests: writers, cold-start initial value, reset on `onDayChange` (P1-006).
- [x] Date chips, inline picker, entry-sheet wiring + component tests (5 saves with one selection, disabled days, no height change, "Lịch" label).
- [x] Date banner + Home + tests.
- [x] `.maestro/sticky-date.yaml`; a deferred-work entry for running Maestro.
- [x] Impeccable pass, Android captures, `impeccable-finish-reviewer`.

**Acceptance Criteria:**
- Given the sheet opens, when the sticky date is yesterday, then "Hôm qua" is selected and the sheet's height equals that of a sheet opened on today.
- Given "Lịch", when tapped, then the picker shows the sticky date's month in the block's place without resizing; picking a day selects it, collapses the picker and labels "Lịch" with the date. Back and a second "Lịch" tap close it.
- Given a sticky date that is not today, when Home shows, then the banner is visible; "Về hôm nay" hides it and the sheet opens on Hôm nay.
- Given every gate, when run, then it exits 0.

## Design Notes

Maestro: the CLI is not installed and CI has no emulator runner, and the 1.5 flow has never run either. Write the flow file now and defer installing and running Maestro (a CI emulator job, or a local run from WSL against the Windows emulator) to deferred-work. Setting it up would mean new tooling outside this story's goal.

## Verification

**Commands:**
- `npm run typecheck && npm run lint && npm test && npm run check:deps && npm run check:locales && npm run check:migrations && npm run check:icons && npm run check:gates && npm run format:check` -- expected: all exit 0

**Manual checks:**
- Android emulator: captures of the sheet on today and on yesterday, the picker open, the "Lịch" label with a picked date, the Home banner (light and dark, font scale 1.3), each reviewed by `impeccable-finish-reviewer`.

## Implementation Notes

- Self-approved on 2026-12-10 under the user's standing instruction (memory: autonomous BMAD runs). The spec is about 2,000 tokens, over the 1,600 target. It is kept whole because it is one user goal: the calendar, the store and the UI cannot ship apart. PR #5 and PR #6 were merged, so the branch was cut from `origin/main` (b217188), not `feat/1-5-log-entry`.
- Decision (an intent gap settled by the recommended option): days before the default wallet's start date are disabled, not left to fail on save. On install day only "Hôm nay" is selectable. Changing the start-date rule is a product call for later.
- The repo has been Prettier-formatted since PR #6, and `format:check` is a CI gate, so changed files are formatted with Prettier (only the files this story touches). This supersedes the run prompt's note that the repo was not formatted.

- `zustand@5.1.0` was installed (exact pin): it was already in `deps-allowlist.json` and the stack, but not yet in `package.json`.
- Impeccable polish on Vietnamese Android captures (`.impeccable/review/s16-vi-*.png`, git-ignored). The app language was switched to `vi` in the emulator's database, keeping the wallet that starts on 2026-12-06 so that past days could be picked. `impeccable-finish-reviewer` returned four material fixes, all applied and recaptured:
  - Date-chip inner padding went from 4 to 8, so at font scale 1.3 the labels no longer run into the pill's rounded ends.
  - While the picker is open, "Lịch" gets an ink outline at the same 1px and a caret-up glyph, matching the "Thêm"/"Thu gọn" pattern.
  - The banner decides one line or two from widths measured off screen. When it stacks, it drops the "·" so it never dangles.
  - The banner text has a vertical inset, so a wrapped first line no longer touches the strip's top edge.

- 2026-12-11, day switcher motion (Impeccable, reviewed by `impeccable-finish-reviewer` and four rounds of `impeccable-motion-reviewer`, final verdict "ship"):
  - The middle of the pill is a clipped swiper strip of three days (before, this, after). It follows the finger 1:1, with a 0.15× rubber band towards the future at today. It slides a whole slot (220 ms, ease-out cubic, native driver) and then writes the day.
  - Each day gets a fresh strip position (`useMemo` on the date, content keyed by day), so the new day mounts centred in the same render that changes it.
  - Arrows and the touch surface stay mounted. The pan responder is created once and reads the latest handlers, so a gesture spanning a re-render keeps its own `dx`.
  - A tap or release during a slide (until the new day is drawn) queues one step.
  - The store's `landing` field drives the fill, "↺ Hôm nay" and the › arrow at the start of each slide.
  - Under Reduce Motion, every change happens in place.
  - The emulator was cold-booted mid-review (overloaded, per the capture memory).
  - Captures: `.impeccable/review/s16b-*` (git-ignored).

## Spec Change Log

- 2026-12-10, user direction after review (the human renegotiated the frozen intent; its bullets above are updated to match):
  - "Lịch" must allow any day. Past days before the wallet's start date are now allowed. AD-6 in the spine is updated: `opening_balance` is the balance at the start of `start_date`, so earlier rows count in spending figures but never in the balance. `finance.walletBeforeStart` and the `startAfterEntries` rule are gone, and epics 1.5, 3.1 and 3.2 are updated to match. Future days stay disabled (AD-7); the user can still ask for them.
  - The Home "Đang ghi cho … · Về hôm nay" banner is replaced by a day switcher under the title:
    - One full-width 48dp pill, "‹ | Hôm nay  Thứ Năm 10/12 | ›". Swipe or tap the arrows to change day; tap the day to open a form-sheet month picker (`app/day-picker.tsx`).
    - Away from today the pill takes the empty-day highlighter fill, and a "↺ Hôm nay" pill appears at the end of the title row. Its slot is always reserved, so nothing moves.
    - The writers in AD-7 now include the day switcher.
  - The entry sheet has a hairline between the date chips and the categories, so "when" and "what" read as two groups.
  - KEEP: the four-chip date row that never reflows; the inline picker held at the block's height; the store, its writers and resets; every review fix above.
- 2026-12-11 (2), user direction: the day switcher moves into the Home header and shrinks. It is a compact 40×208dp pill centred between the title and a round icon-only "↺" button; the sides share the spare width, so it stays centred down to about 340dp. The label drops the weekday for the last three days ("Hôm nay 11/12").
- 2026-12-12, user direction: the day switcher drops its fill and outline (it no longer turns `empty-day-fill` away from today; "↺" alone marks a past day) and sits on the page. The day's slot is sized to the longest label the year can show, measured off screen, so the carets hug the words without moving between days.

## Review Triage Log

| # | Source | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | ECH, BH | "Lịch" during the creator unmounts it and loses the draft; closing a picker opened from the panel returns to the numpad | medium | patch | The date row sits above the block and stays live in `create`; `toggleCalendar` sets `date` from any mode. Fix: row inert while creating, picker returns to the mode it came from. |
| 2 | BH | "Lịch" is a `button` with `selected` in a radiogroup of radios | low | patch | With a picked custom day no radio in the group is checked for a screen reader; direct role/state change. |
| 3 | ECH, BH | A picked-day label wider than the sample changes the shared scale for all four chips | low | patch | `measured` includes the live `calendarLabel`; en "May 28" can exceed "Dec 22". Direct fix: measure one sample per month, not the live label. |
| 4 | VG, BH | Orphaned JSDoc above `chipLabelFit`; `sharedLabelScale` undocumented | low | patch | Misplaced block; direct move. |
| 5 | ECH, BH | `onDayChange` tests leak the pinned clock, zone, listeners and timer | low | patch | Their `afterEach` only restores real timers; a later describe or a failed test inherits the state. |
| 6 | VG | Removing `useDayWatch()` from the root layout fails no test | medium | patch | Pre-verified gap: only `day-watch.test.ts` calls the hook, in isolation. |
| 7 | ECH, BH, VG | The sticky date is never clamped to the wallet start date; the picker can open on an unreachable month | maybe-false | defer | Unreachable in v1 so far (one wallet, start date fixed at setup); real (medium) once Epic 3 changes the default wallet or its start date. |
| 8 | BH | Banner relies on Android live regions; iOS may not announce it | maybe-false | defer | Needs a VoiceOver run; iOS captures are already deferred. |
| 9 | ECH | A throwing listener stops the midnight timer | low | reject | The only listener is the store reset, which cannot throw; the fix adds error handling for an unshown state. |
| 10 | ECH, BH | DST shift or a clock/zone change while open delays the reset | low | reject | DST transitions fall after midnight in practice and Vietnam has none; the foreground check catches clock changes on the next return. |
| 11 | ECH, BH | A 24 h `setTimeout` triggers RN's long-timer warning and does not run in the background | false | reject | RN 0.88 `Libraries` has no long-timer warning (grep for "long period" and `MAX_TIMER_DURATION` finds none); the background case is `useDayWatch`'s job. |
| 12 | ECH | `addDays` with NaN returns `NaN-NaN-NaN` | false | reject | Every caller passes a literal offset; `utcDate` already rejects a bad date. |
| 13 | ECH | Chips flash disabled while the wallet query loads | false | reject | `useLiveQuery` reads synchronously on the first render (Story 1.5), so `defaultWallet` is set on the first frame. |
| 14 | ECH | Picker keeps the old month if the selection changes while it is open | low | reject | Only a midnight reset can do that (chip taps close the picker); the arrows still bound it. |
| 15 | ECH | Label fit: no lower bound, icon room ≤ 0, two lines may truncate, stale `PixelRatio` font scale | low | reject | Needs chips far narrower than a 320dp phone gives, or a font-size change while the sheet is open; each fix adds branches. |
| 16 | ECH | The store reads `today()` at import, before a test pins the clock | false | reject | At runtime the module loads with the system clock; tests reset the store explicitly. |
| 17 | ECH | Picking yesterday in the picker leaves "Lịch" unlabelled | false | reject | Intended: a day that a quick chip names selects that chip (DESIGN.md date-chip). |
| 18 | BH | Selection rule `isSelectableDay` lives in `ui/`, not shared with `validateNewEntry` | low | reject | Two comparisons that mirror AD-6/AD-7; moving it into domain adds public surface for no failure seen. |
| 19 | BH | vi `weekdayShort` uses the full weekday, so the vi short-weekday keys are dead | low | reject | The full name is the specified copy ("Thứ Bảy 22/11"); the keys exist for vi/en parity. |
| 20 | BH | `sticky-date.test.ts` disables the layer lint rule twice | low | reject | A test-only reach into core to pin the clock; no runtime harm. |
| 21 | BH | Day-change render staleness when the sticky date is already on the new day | false | reject | The sticky date can never be later than the old today, so the reset always changes the value and re-renders both readers. |
| 22 | BH | Maestro flow does not check the saved entries' dates and needs a prepared install | low | reject | The feed that could show dates arrives in 1.7; the precondition is recorded in the deferred Maestro entry. |
| 23 | BH | Review diff omits the lockfile, spec and epic context | false | reject | Left out on purpose: the spec is the claims file, and the lockfile only records `zustand@5.1.0`, an allowlisted dependency. |
