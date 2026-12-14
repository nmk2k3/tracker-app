---
title: 'Story 1.7: Home figures and recent feed'
type: 'feature'
created: '2026-12-12'
status: 'done'
baseline_commit: 'aabe2f7d7923b143dcaef350d43bd71494874ab9'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md'
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Home shows only a title, the day switcher and an empty state, so after logging the user cannot see what is left, what this month cost, or what they logged (FR9, CAP-1, CAP-7).

**Approach:** Pure finance `domain/` figure and feed functions (AD-6, AD-21), one `useHomeData()` live hook, and two Home widgets under the existing header: the headline figures ("Còn lại", "Đã chi tháng này") and the recent feed (last 7 logged days, day-group headers, entry rows). The page scrolls, so the day switcher claims only horizontal drags.

## Boundaries & Constraints

**Always:**
- AD-6 figures, computed in `finance/domain` from live rows, never stored:
  - Wallet balance = `opening_balance` + income − expense + transfers in − transfers out, counting only live rows dated on or after `start_date`. Earlier rows count in spending figures, never in the balance.
  - Money left = the sum of the balances of non-deleted wallets (archived ones included). It is the same function the Wallets total will use.
  - Spent this month = live `expense` entries whose `occurred_on` falls in `today()`'s local month, whatever the wallet's `start_date`.
  - Day total = the day's live expense entries only; income and transfers never count.
- AD-21: `finance/app` exports a `FeedRow` union (`{type:'entry', …} | {type:'transfer', …}`) and `groupByDay(rows)`. The Home window is the last 7 logged days (a day with at least one entry or transfer), never a row count. Days run newest first; rows within a day run newest `created_at` first.
- AD-14: Home's data comes from one `useHomeData()` hook built from drizzle query builders (no raw `sql`). It re-renders after any save and on `onDayChange`. `fin_transfer` does not exist yet (Epic 3); the hook passes no transfers, while the domain and its tests cover them.
- The header stays exactly as it is: the title, the centred `DaySwitcher` and the reserved "↺" slot. The figures and the feed go under it, and the whole page scrolls; the add button stays fixed. The figures are always shown (0 before any entry). `HomeEmptyState` takes the feed's place until the first entry exists.
- Day switcher: a vertical drag that starts on it scrolls Home. It claims only a horizontal move (`onMoveShouldSetPanResponder`, |dx| > |dy| past the tap slop); a tap without movement still opens the month picker; swipe, arrows, the rubber band and Reduce Motion behave as before.
- DESIGN.md: headline-figure (label `label`/`ink-secondary`, figure `amount-display`/`ink-primary`, two side by side, no card), on one line and shrinking to fit with every digit shown. day-group-header (date in `label`, total in `meta`, right-aligned). entry-row (56px minimum; it grows at large font sizes rather than truncating). It holds the category icon (24px, `ink-secondary`), the label (the note if there is one, else the category), the wallet name in `meta`, and the amount on the right in `amount` (income `+`, expense `−`). A transfer row is `transfer`-coloured with `→` between the wallet names. Hairline dividers. Amounts and dates are formatted only through `platform/format`. Screen readers read amounts with sign and currency.
- Every new string has keys in both vi and en. Visual work goes through Impeccable and the user's taste: friendly, no cards, no slabs, no reflow.
- Required testIDs: `home.figures`, `home.figure.left`, `home.figure.spent`, `home.feed`, `home.feed.day.<YYYY-MM-DD>`, `home.feed.row.<id>`.

**Never:** tapping a figure or a row (the links come in Epics 3 and 4, and edit and delete in 1.8), swipe to delete, a `fin_transfer` table or migration, a balance column, pagination or a "see more" control, new runtime dependencies, chart code on the Home route, or network calls.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Setup only | opening 1.500.000, no entries | Còn lại 1.500.000 ₫, Đã chi 0 ₫, empty state | N/A |
| Mixed rows | income, expense, transfers in and out, a tombstoned entry, an archived wallet | hand-computed balances; tombstones ignored | N/A |
| Before start_date | start 12-06; expense 50k on 12-04, 30k on 12-07 | balance −30k; spent this month 80k; 12-04 is in the feed with total 50k | N/A |
| Month edge | expenses on 11-30 and 12-01, today 12-12 | spent counts 12-01 only | N/A |
| Day total | a day with 2 expenses, 1 income, 1 transfer | total = the two expenses | N/A |
| Window | 9 logged days with gaps | the latest 7 logged days, all of their rows | N/A |
| Large amount | 999.999.999.999 ₫ left | one line, shrunk, every digit shown | N/A |
| Midnight | today becomes 2027-01-01 | spent resets to the new month; "Hôm nay" relabels | N/A |

</frozen-after-approval>

## Code Map

- `src/trackers/finance/domain/figures.ts` (new, +table-driven test): `walletBalance`, `moneyLeft`, `spentInMonth`, `dayTotal`. Takes plain row shapes (`kind`, `value`, `occurredOn`, `walletId`, `deletedAt`; a transfer has `fromWalletId`, `toWalletId`, `amount`). Pure TS; it may import `core/domain/calendar`.
- `src/trackers/finance/domain/feed.ts` (new, +test): the `FeedRow` types, `groupByDay(rows)` → `{ date, total, rows }[]`, and `recentDays(rows, 7)`. Transfers are grouped by day but excluded from totals.
- `src/trackers/finance/infra/read-queries.ts`: add `homeEntriesQuery(db)`, which reads FROM `entry` inner-joined with `tracker` and `fin_entry` (live finance entries: `id, occurredOn, value, kind, note, createdAt, walletId, categoryId`). Reuse `walletsQuery` and `categoriesQuery`.
- `src/trackers/finance/app/queries.ts` (+`queries.test.ts`): `useHomeData()` → `{ loaded, moneyLeft, spentThisMonth, days, hasEntries }`. Map the category and wallet labels (`categoryLabelKey`, `walletLabelKey`), follow `today()` through `onDayChange` (`useSyncExternalStore`), and re-export `FeedRow` and `groupByDay`. Keep `useHasEntries` for the empty state.
- `src/trackers/finance/ui/home-figures.tsx`, `home-feed.tsx` (new, +tests): the widgets, reusing `Icon` (`isIconName` fallback `dots-three`), `useT` and `formatMoney`/`formatDate`. The day label uses the relative word for the last three days ("Hôm nay"/"Hôm qua"/"Hôm kia", the same rule as `dayParts` in `day-switcher.tsx`) and `weekdayShort` for older days.
- `src/trackers/finance/ui/day-switcher.tsx` (~L144–183): move the claim from start to a horizontal move. The tap goes through a press handler that does not block native scrolling. Keep `latest`/`useState` responder pattern.
- `app/(tabs)/index.tsx`: wrap the header, the figures and the feed or empty state in a `ScrollView` with bottom padding that clears the add button. Do not change the header.
- `locales/{vi,en}.json`: `finance.home.figures.{left,spent}`, the row and day-header spoken labels, `finance.home.feed.*`.
- `deferred-work.md`: the NFR2 cold-start entry; close the 1.6 vertical-drag item.

## Tasks & Acceptance

**Execution:**
- [x] `finance/domain/figures.ts` + `figures.test.ts` -- table-driven over mixed rows, before-start rows, month edges, tombstones, archived wallets -- TEA P0-007/8/9.
- [x] `finance/domain/feed.ts` + test -- grouping, ordering, the 7-logged-day window, totals with transfer fixtures.
- [x] `infra/read-queries.ts`, `app/queries.ts` + tests -- `useHomeData` on real migrations; updates after `logEntry` and on day change.
- [x] `ui/home-figures.tsx`, `ui/home-feed.tsx` + component tests (testIDs and accessibility labels).
- [x] `ui/day-switcher.tsx` + test -- move-only claim; tap still opens the picker.
- [x] `app/(tabs)/index.tsx` -- ScrollView composition.
- [x] Locales, deferred-work, Impeccable pass, Android captures, `impeccable-finish-reviewer`.

**Acceptance Criteria:**
- Given entries exist, when one more is saved from the sheet, then Home's figures and today's group update without a restart.
- Given a scrollable Home, when a vertical drag starts on the day switcher, then the page scrolls and the day does not change.
- Given every gate, when run, then it exits 0.

## Review Triage Log

| # | Source | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | BH, ECH | Two "has entries" sources (`useHomeData().hasEntries` and `HomeEmptyState`'s own `useHasEntries()`) can disagree and show neither feed nor empty state | low | patch | Unreachable today (every finance entry comes from `logEntry` with a value and a kind), but the fix is a deletion: `HomeEmptyState` no longer reads, Home's ternary decides. |
| 2 | BH | Transfers placeholder feeds only the feed; `moneyLeft` and `hasEntries` ignore it | low | patch | Epic 3 wiring one place would leave the balance wrong; one module-level `NO_TRANSFERS` now feeds all three. |
| 3 | BH | `homeEntriesQuery` doc claims edits re-run it, but only `entry` changes do | low | patch | drizzle live queries follow the FROM table; doc now requires commands that change `fin_entry` to write `entry.updated_at` (Story 1.8). |
| 4 | BH | Grid-alignment comments assume the default font and side-by-side figures | low | patch | Comments corrected. |
| 5 | BH | A Home comment line exceeds 120 columns; `tabs-layout.test.tsx` header is stale | low | patch | Rewrapped and updated. |
| 6 | VG | The mid-slide tap guard in the day switcher is never exercised (Reduce Motion mocked on) | medium | patch | Pre-verified gap; a test with Reduce Motion off now presses the day mid-slide and fails if the guard is removed. |
| 7 | VG | The "swipe never opens the picker" assertions cannot fail: tests drive the swiper's handlers, never the `Pressable` hand-off | medium (unverified in tests) | defer | RNTL does not negotiate nested responders. On the emulator 8 of 9 sideways swipes stepped the day (logcat: pressIn → claim at dx 11–15 → grant → pressOut, no press); one swipe right after the app recovered from a System UI ANR opened the month picker instead. Settle on a healthy device or a Maestro swipe flow. |
| 8 | BH | `homeEntriesQuery` reads every live entry and recomputes on each save | maybe-false (medium if real) | defer | Fine at ~1,000 entries by inspection; settle with the NFR2 measurement at 1,000 and 10,000 entries. |
| 9 | BH, ECH | `HomeData.loaded` unused: a failed first read shows 0 ₫ like a real zero | low | reject | `useLiveQuery` reads synchronously on the first render (Story 1.5), so only a failing database read shows it, and that path has the database-error gate; fix adds a branch. |
| 10 | BH, ECH | An entry whose wallet is tombstoned renders an empty wallet name | false | reject | AD-6/EXPERIENCE: a wallet with entries can only be archived (archived wallets stay in `walletsQuery`); delete is offered only for wallets with no entries. |
| 11 | ECH | `monthKey` throws on an invalid `occurred_on` and crashes Home | false | reject | Every entry is written by `logEntry`, which rejects a non-`YYYY-MM-DD` date (`finance.dateInvalid`). |
| 12 | BH | A row with a note drops the category from its label and spoken label | false | reject | DESIGN.md/EXPERIENCE.md note-field: the note replaces the category name as the row label; the icon still shows the category. |
| 13 | BH | Fallback paths untested (`dots-three` icon, unknown category/wallet, kind filter) | low | reject | The unknown-category and unknown-wallet paths are unreachable (category and wallet FKs, no hard deletes); test-only additions. |
| 14 | ECH | A claimed sideways swipe can be stolen by the page scroll when the finger drifts | maybe-false (low) | reject | `PanResponder` blocks the native responder on grant (default `onShouldBlockNativeResponder`), so the Android ScrollView cannot intercept; on-device swipes stepped the day. |
| 15 | ECH | `useToday` reads the live clock while the day-change notification lags after resume | low | reject | `useDayWatch` calls `checkDayChange()` on AppState active and a midnight timer runs while open; a string snapshot cannot tear objects. |
| 16 | BH | The day header separates weekday and date with two literal spaces | low | reject | Cosmetic; renders correctly at every captured font scale. |

## Design Notes

NFR2 (< 1 s cold start, median of 5, ~1,000 entries, a named low-end device) is deferred. It needs a release build on a physical low-end Android phone. The user has only the emulator, the EAS build is theirs to run, and an emulator figure would not meet the AC. This story keeps AD-14's levers in place: one hook, no network, no chart code. It records the procedure in deferred-work: seed 1,000 entries, cold-start 5 times, time `am start -W` until `home.figures` is drawn, and take the median.

Gesture: `PanResponder` blocks the native responder by default (`onShouldBlockNativeResponder` defaults to true, whereas `Pressability` blocks only with `blockNativeResponder === true`). The current start claim would therefore pin a vertical drag inside an Android `ScrollView`.

## Verification

**Commands:**
- `npm run typecheck && npm run lint && npm test && npm run check:deps && npm run check:locales && npm run check:migrations && npm run check:icons && npm run check:gates && npm run format:check` -- expected: all exit 0

**Manual checks:**
- Android emulator, Vietnamese: Home with entries over several days, light and dark, font scale 1.3, a narrow screen (360dp), a large amount, and a vertical drag from the switcher. Reviewed by `impeccable-finish-reviewer`.

## Implementation Notes

- Self-approved on 2026-12-12 under the user's standing instruction (memory: autonomous BMAD runs). PR #7 (1.6) is still open, so the branch `feat/1-7-home-feed` was cut from `feat/1-6-sticky-date`.
- Decisions taken by recommendation (choices the run prompt left open):
  - The whole page scrolls, header included. The run prompt requires a vertical drag from the switcher to scroll Home, which a pinned header could not do.
  - Rows and figures are not interactive yet.
  - A day with no expense shows no total.
- Token count about 2,000, over the 1,600 target; kept whole because it is one user goal (figures, feed and the scrolling page ship together).
- Implementation ran in a subagent; it was cut off once by a network error (EAI_AGAIN) and resumed with its own partial edits intact. It added `monthKey` to `core/domain/calendar` so month bucketing stays in the calendar (AD-7), an `arrows-left-right` glyph for transfer rows, and `useToday()` in `finance/app/queries`.
- Day switcher: `PanResponder` claims only on a horizontal move (`claimsSwipe`: past the 8px slop and more across than down); the tap is a plain `Pressable` (`home.day.open`) that yields to the swipe and to the native scroll; the swipe surface is `home.day.swipe`. Verified on the emulator: a vertical drag that starts on the day label scrolls Home (`.impeccable/review/s17-drag-from-switcher.png`). The 1.6 deferred item is closed.
- Impeccable polish on Vietnamese Android captures (`.impeccable/review/s17*`, git-ignored; demo rows seeded into the emulator database). `impeccable-finish-reviewer` round 1 returned five material fixes; round 2 said "ship":
  - Row amounts and day totals: one line, shrink to fit, at most 55% of the row, so the label keeps its room (a −999.999.999.999 ₫ row at 360dp, fonts 1.0 and 2.0).
  - The dotted paper moved inside the `ScrollView` (`home.paper`), so the dots scroll with the rows; the status-bar strip is plain `surface-base`. Header 64 + figures 32/64 + feed 16 + day header 48 put the first row on the 16dp grid.
  - Figures stack (each on the full width) only when side by side would draw one below 0.8 × its unscaled 34px (`figuresStack`, measured off screen at the OS font scale). Normal balances stay side by side at fonts 1.0 and 1.3; a 13-digit balance stacks.
  - Entry-row label: one line with ellipsis at font scale ≤ 1 (the 56px ruled line); it wraps and the row grows above that.
  - Transfer rows cannot be captured until `fin_transfer` exists (Epic 3); component tests cover them.
- Out of scope, reported to the user: on Android the header title ignores `minimumFontScale` and shrinks to ~11px at 360dp with font 1.3 (pre-existing since 1.6; the header was frozen for this story).
- Full-suite runs while the emulator and Metro were up timed out in three untouched suites (toast, root-layout, landmark-sketch); they pass alone, so the final gate run happens with Metro stopped.
