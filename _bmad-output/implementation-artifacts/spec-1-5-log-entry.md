---
title: 'Story 1.5: Log an expense or income from Home'
type: 'feature'
created: '2026-12-06'
status: 'done'
baseline_commit: '4a9af4d6dfe0dd203456768e45d07c6185a1e596'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md'
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After setup, Home only says "Ghi khoản đầu tiên"; nothing can be logged. Trabit's core promise (CAP-1, FR1/FR2) is logging a purchase in three taps: add-button, category, Lưu.

**Approach:** Add `fin_category` (seeded defaults by stable key) and `fin_entry`, a finance `logEntry` command that writes `entry` + `fin_entry` + `finance.lastWalletId` in one transaction, live query hooks on drizzle `useLiveQuery`, and an entry-sheet route (amount on the shared numpad, two-row category chips, Lưu) opened from a Home add-button and the empty state's action. Save closes the sheet, shows a 2 s "Đã lưu" toast and fires a light haptic.

## Boundaries & Constraints

**Always:**
- AD-3/AD-10: `entry.value` = amount (minor units), `entry.kind` = the category's kind, `entry.subject_key` = category id; `fin_entry(entry_id PK→entry.id, wallet_id→fin_wallet.id, category_id NOT NULL→fin_category.id)`. A missing category resolves to `other` inside `logEntry`, not in the UI.
- Default categories (key → kind): `food`, `transport`, `shopping`, `bills`, `entertainment` (expense), `salary` (income), `other` (expense). Labels from `finance.category.<key>` (vi: Ăn uống, Đi lại, Mua sắm, Hóa đơn, Giải trí, Lương / Thu nhập, Khác). `ensureSeeded` upserts them by key; migrations carry no data.
- AD-5/AD-7: amount from `parseMoney(buffer, exponent)` only; `occurred_on` = `calendar.today()` in this story; `MAX_AMOUNT_MINOR` and `NOTE_MAX_CHARS` (100) live in finance `domain/`.
- AD-9: default wallet only from domain `resolveDefaultWallet` (last-used if active, else oldest active); `finance.lastWalletId` written only by `logEntry`, in its transaction. UI reads only through finance query hooks on drizzle `useLiveQuery`.
- AD-16: one transaction per command; repositories take `tx`; any repository throw rolls back both rows and returns `finance.saveFailed`.
- Required testIDs: `home.add`, `entry.numpad.<key>`, `entry.category.<key>`, `entry.save`.
- Visual work goes through Impeccable within DESIGN.md: friendly and modern, no full-width slab buttons, no big cards, no banking look. Numpad keys stay ≥ 48dp.

**Never:** date chips or sticky date (1.6), Home figures/feed (1.7), edit/delete/undo or the discard dialog (1.8), "+ Mới" (1.9), a wallet selector UI (hidden while one wallet exists; Epic 3), a note field in the UI (the command still validates `note`), hand-edited migrations, AsyncStorage/MMKV, new runtime deps outside `deps-allowlist.json`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Happy expense | 25000 VND, `food` | `entry`(value 25000, kind expense, subject_key=food id, today) + `fin_entry`; `finance.lastWalletId` set | N/A |
| Income | 5000000, `salary` | kind `income` | N/A |
| No category | 30000, none | filed under `other`, kind expense | N/A |
| Amount empty / 0 | buffer `''` or `0` | Lưu disabled | command also rejects `finance.amountInvalid` |
| Over limit | `MAX_AMOUNT_MINOR + 1`, ≤ 0, non-integer | nothing written | `finance.amountInvalid` |
| Future date | tomorrow | nothing written | `finance.dateInFuture` |
| Before wallet start | day before `start_date` | nothing written | `finance.walletBeforeStart` |
| Archived wallet | `archived_at` set | nothing written | `finance.walletArchived` |
| Unknown wallet/category | bad id, tombstoned or archived | nothing written | `finance.walletNotFound` / `finance.categoryNotFound` |
| Long note | 101 characters | nothing written | `finance.noteTooLong` |
| Write fault | `fin_entry` insert throws after `entry` insert | neither row persisted, sheet stays open with input and an inline message | `finance.saveFailed` |

</frozen-after-approval>

## Code Map

- `src/trackers/finance/infra/schema.ts` -- add `finCategory` (id, key nullable + partial unique live index, label nullable, kind CHECK income|expense, icon, archived_at, deleted_at, timestamps) and `finEntry` (FKs above). May import core `infra/schema` read-only for `entry`. Then `npm run db:generate -- --name finance_entry`.
- `src/trackers/finance/infra/` -- new `category-repository.ts` (insert, find live by key/id, list live), `entry-repository.ts` (`insertFinEntry(tx,…)`); `wallet-repository.ts` add `findWalletById`. All exclude tombstones (AD-17).
- `src/trackers/finance/domain/` -- `category.ts` (kinds, defaults with icons, `OTHER_CATEGORY_KEY`, `categoryLabelKey`, `orderCategories` by usage: expense then income, usage desc, seed order, `other` last), `entry.ts` (`NOTE_MAX_CHARS`, `validateNewEntry`), `wallet.ts` (`isWalletActive`, `resolveDefaultWallet`), `error-codes.ts`. Pure; ≥ 90 % coverage.
- `src/trackers/finance/app/ensure-seeded.ts` -- split into the tracker upsert and category upsert; update the "creates nothing but the tracker" test.
- `src/trackers/finance/app/log-entry.ts` -- the command. Finance app cannot import core `infra`, so add a core operation `src/core/app/entry-operations.ts` (`insertTrackerEntry(tx, …)` over `core/infra/entry-repository.insertEntry`). Write the setting with `upsertSettings(tx, …)` from `core/app/setting-commands.ts`; read it with `getSetting`. Pattern: `complete-setup.ts` and its fault-injection test.
- `src/platform/db/` -- export a `useLiveQuery` wrapper over `drizzle-orm/expo-sqlite`'s (it listens through `expo-sqlite.addDatabaseChangeListener`, so tests mock that with an emitter). Finance app hooks: `useEntrySheetData()` (ordered live categories, default wallet), `useHasEntries()`.
- `src/ui/` -- reuse `TapTarget`, `RoundButton`/`PillButton`, `sheetOptions`, theme tokens, `Icon` (add `plus` and category glyphs copied from `@phosphor-icons/core`). New: `toast.tsx` (host + `showToast`, 2 s, announced, ink-primary on surface-base), `haptics.ts` (`lightImpact()` over `expo-haptics`, no-op when the native module is missing).
- `src/trackers/finance/ui/` -- `entry-sheet.tsx`, `category-chips.tsx`; reuse `numpad.tsx` with `testIDPrefix="entry.numpad"`; `home-empty-state.tsx` gains its action. `bufferToDisplay`, `pressNumpadKey`, `parseMoney` from `platform/format`; currency from `appCurrencyCode()`.
- `app/entry.tsx` (new route, `Stack.Screen` with `sheetOptions`), `app/_layout.tsx` (register the route, mount the toast host), `app/(tabs)/index.tsx` (add-button `home.add`, empty state hidden once an entry exists).
- `locales/{vi,en}.json` -- categories, sheet copy, toast, error codes.
- `.maestro/log-entry.yaml` -- new flow.

## Tasks & Acceptance

**Execution:**
- [x] `src/trackers/finance/domain/{category,entry,wallet,error-codes}.ts` + tests -- rules, ordering, default wallet, codes -- AD-5, AD-9, AD-10
- [x] `src/trackers/finance/infra/schema.ts`, repositories, `drizzle/` (generated) -- tables and repos -- AD-3, AD-17, AD-19
- [x] `src/trackers/finance/app/ensure-seeded.ts` + test -- seed defaults idempotently by key -- AD-18, FR8
- [x] `src/core/app/entry-operations.ts`, `src/trackers/finance/app/log-entry.ts` + integration tests (every matrix row, fault injection, `lastWalletId`) -- AD-16, P0-005, P0-006, P3-002
- [x] `src/platform/db/live-query.ts`, finance query hooks + tests -- AD-9
- [x] `src/ui/{toast,haptics,icons}.tsx` + tests; `npx expo install expo-haptics` (already allowlisted) -- UX-DR33
- [x] `src/trackers/finance/ui/{entry-sheet,category-chips,home-empty-state}.tsx`, `app/entry.tsx`, `app/_layout.tsx`, `app/(tabs)/index.tsx` + component tests -- UX-DR8, DR9, DR13, DR14, DR15, DR34
- [x] `locales/*.json` -- keys in both files -- AD-12
- [x] `.maestro/log-entry.yaml` -- three-tap flow -- TC-3, P1-017
- [x] Numpad reducer tests: confirm exponent 0/2, decimal, backspace, leading zeros, fraction cap, 12 digits; add any gap -- P0-003, P0-004

**Acceptance Criteria:**
- Given Home after setup, when the user taps `home.add`, types 25000, taps `entry.category.food` and `entry.save`, then the sheet closes, "Đã lưu" shows for ~2 s, and one expense of 25.000 ₫ dated today exists (three taps).
- Given the entry sheet, when it opens, then focus is on the amount, chips list expense then income ordered by usage, and selecting a chip fires a light haptic; tapping the selected chip again clears it.
- Given a phone ≤ 360dp wide (or text scaled above 1.3), when the sheet renders, then three categories and "Thêm" sit in two full rows (five and "Thêm" on wider phones), and numpad keys are ≥ 48dp.
- Given at least one live entry, when Home renders, then the empty state is hidden and the add-button stays.
- Given every gate script, when run, then each exits 0.

## Implementation Notes

- Self-approved on 2026-12-06 under the user's standing instruction. Kept the full spec (~2,300 tokens, over the 1,600 target): it is one user goal, and splitting data from UI would leave the three-tap AC untestable. Branched from `feat/1-4-first-launch` because PR #4 merged into `feat/1-3-visual-foundation`, not `main`.
- Impeccable polish and finish review (Android emulator captures in `.impeccable/review/1-5-*.png`, git-ignored):
  - Superseded by the 2026-12-08 change below: chips no longer wrap freely or scroll sideways.
  - Chips use `minHeight` 40, so they grow with the OS font size instead of clipping.
  - Android gets a drawn handle, because the native formSheet has no grabber there.
  - The toast fades out as well as in, and neither fade runs under Reduce Motion.
  - Home sets a dark status bar on the light theme.
- Sheet corner radius: on Android, react-native-screens ignores `sheetCornerRadius` and keeps the platform's ~28dp. This is accepted as a platform adaptation.
- `useLiveQuery` now also reads synchronously on the first render (the SQLite driver is synchronous). This fixes a device-observed race: without it, the Android `fitToContents` sheet measured an empty chip area before drizzle's async first read landed. A side effect is that `loaded` is true from the first frame, and Home no longer flickers its empty state.

## Spec Change Log

- 2026-12-08, user direction after review:
  - Uneven chip rows looked ragged, so the sheet now shows at most two rows. Each row is stretched edge to edge, holding the top five categories by rank (three at ≤ 360dp or text above 1.3) plus a dashed "Thêm" chip.
  - "Thêm" opens the remaining categories in the numpad's place, at the numpad's height, so the sheet never resizes and no second sheet stacks (UX-DR34). They appear in two even columns under "Khoản chi" and "+ Khoản thu".
  - A pick from "Thêm" takes the last visible slot. Picking a chip, tapping "Thu gọn", or Android Back closes the panel.
  - This replaces UX-DR34's sideways-scrolling rows for small phones.
  - Income vs expense: the amount now shows its side once it is non-zero. It reads "−" in the expense colour or "+" in the income colour, with "Khoản chi" or "Khoản thu" under it, and the screen-reader label leads with the side.
  - The side still comes from the category (AD-3); there is no separate Chi/Thu toggle, so they can never disagree.
  - Creating a category stays in Story 1.9 ("+ Mới", AD-10). It will join the "Thêm" panel.
- 2026-12-08 (2), second round of user direction:
  - The side is now chosen on a Chi/Thu toggle at the top of the sheet. The chips show only that side's categories, so kind and category always agree (AD-3), and switching sides clears the category.
  - An expense with no category still files under "Khác" (AD-10). An income has no fallback, so Save stays disabled with the hint "Chọn một danh mục thu" until one is picked.
  - The "+" prefixes on income chips and the panel header are gone, as is the sign on the sheet's amount. The side is shown by the toggle's word and colour.
  - Deviation from DESIGN.md: the income/expense colours, which DESIGN.md reserves for amounts and chart marks, now also fill the active toggle segment and the selected chip.
  - The sheet's amount is coloured by side once non-zero. The chip grid reserves two rows of height, so switching sides never resizes the sheet.
  - Story 1.9's inline creation is pulled into this story:
    - A dashed "Mới" chip sits on the sheet when nothing is hidden, or at the end of the "Thêm" panel. It opens `CategoryCreator` over the chips and numpad, with no second sheet (UX-DR24).
    - The creator has a name field and "Tạo" pill, then a 5-column grid of 30 Phosphor glyphs. "tag" is preselected and first; for income, the income glyphs come next.
    - `createCategory` (finance app, one transaction) validates in this order: name required (normalised: NFC, trimmed, inner spaces collapsed), at most 30 characters, kind, icon from `CATEGORY_ICONS`. Then it checks uniqueness among active categories of the same kind, case-insensitive, against seeded labels in both locales (AD-10).
    - The command inserts with `key` null, and the sheet then selects the new category. "Huỷ" and Android Back return to where the creator was opened from.
- 2026-12-08 (3), third round of user direction:
  - The income side gets its own fallback, so Save never waits for a category. A seeded `other_income` (kind income, "Khác", "…" glyph) joins `DEFAULT_CATEGORIES`, and `ensureSeeded` adds it to existing installs by key.
  - `logEntry` takes an optional `kind` that picks the fallback when `categoryId` is missing (expense by default); a given category still decides the kind (AD-3). AD-10 in the spine is updated to match.
  - The hint "Chọn một danh mục thu" and its `finance.entry.pickIncomeCategory` key are removed.
  - "Mới" now lives only at the end of the "Thêm" panel, on both sides; "Thêm" is always on the sheet, even when nothing else is hidden, and keeps its own width so it never stretches alone on a row; it reserves the width of its longer label ("Thêm"/"Thu gọn"), so opening or closing the panel never reflows the chips.
  - The panel is no longer a separate block: opened, the hidden categories and "Mới" flow on in the same rows right after "Thu gọn", with the same gaps, as ordinary chips ("Mới" at most half wide). The chips + numpad block holds its closed height and scrolls, so the sheet never resizes.
  - Found on device: switching sides now closes the "Thêm" panel, and the on-sheet "Mới" chip keeps its own width so it never stretches into a slab alone on a row.

## Review Triage Log

| # | Source | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | ECH | Live query error before first read leaves `loaded` false: Save silently disabled, empty state never shown | low | reject | Needs a database read error after a successful startup gate; unlikely, and the fix adds an error state. |
| 2 | ECH, BH | Save disabled with no reason when no active wallet exists | maybe-false | defer | Unreachable in 1.5 (no archive or delete UI); becomes real once Epic 3 lets wallets be archived. |
| 3 | ECH | `/entry` opened by deep link has no back history, so save cannot close the sheet | low | patch | `router.back()` with an empty stack is a no-op; direct correction: fall back to `replace('/')`. |
| 4 | ECH | Double-tapping the add-button pushes two entry sheets | medium | patch | `openEntry` calls `router.push` on every press; nothing guards a press during the transition. |
| 5 | ECH, BH | Seeding re-creates a tombstoned default category | maybe-false | defer | No category delete exists until Story 4.4; real then (medium). |
| 6 | ECH | `getSetting` throwing during render crashes the sheet | false | reject | `getSetting` returns a Result for a declared key; a database failure is already handled by the startup gate. |
| 7 | ECH | Selected category disappears while the sheet is open | false | reject | No surface can archive or delete a category while the sheet is open in v1 so far. |
| 8 | VG | Root `ToastHost` mount is untested | medium | patch | Pre-verified gap: removing `<ToastHost />` keeps CI green. |
| 9 | VG | Entry route's save→close wiring is untested | low | patch | Pre-verified gap; folded into #3's route test. |
| 10 | BH | Nothing stops `other` from being archived | maybe-false | defer | No archive command until Story 4.4, whose domain must reject it (AD-10). |
| 11 | BH | No CHECK that a category has a key or a label | low | reject | Only seeding writes categories in 1.5 and it always sets a key; adds a constraint for an unreachable state. |
| 12 | BH | Category stored in both `subject_key` and `fin_entry.category_id` | false | reject | Mandated by AD-3 ("finance uses the category id" for `subject_key`); AD-17 requires edits to re-derive both. |
| 13 | BH | Haptic fires on deselect too | low | patch | Direct correction: fire only when a tap selects (UX "light tick on chip selection"). |
| 14 | BH | Live regions are Android-only; iOS VoiceOver hears no amount change, toast may be swallowed | maybe-false | defer | Needs an iOS device to verify (iOS captures already deferred). |
| 15 | BH | `TAB_BAR_HEIGHT` hard-coded | low | reject | Correct on the emulator capture; native tabs expose no height hook; portrait-only phones (EXPERIENCE). |
| 16 | BH | `normalizeNote` returns `unknown` with a cast | low | reject | Typing nit; runtime validation is tested. |
| 17 | BH | Numpad task ticked without diff evidence | low | reject | Fix edits this spec; `src/platform/format/numpad.test.ts` already covers every listed case. |
| 18 | BH | `epic-1-context.md` changed in this diff | false | reject | Regenerated by this workflow because DESIGN.md was newer. |
| 19 | BH | Selected chip uses the accent fill | false | reject | DESIGN.md `category-chip.selectedBackground` is `{colors.accent}`. |
| 20 | BH | `finance.lastWalletId` read outside the live queries | false | reject | AD-9 makes `logEntry` the only writer (now enforced as read-only in the settings port) and it always inserts an entry. |
| 21 | BH | Double-tap test reaches React Native's `testOnly_pressabilityConfig` | low | reject | A test-only hook React Native exposes on purpose; the mutation check proved the test catches a missing guard. |
| 22 | BH | Maestro flow does not prove the entry persisted | low | patch | Direct addition: relaunch without clearing state and assert the empty state stays hidden. |

## Design Notes

`logEntry({ amount, walletId, categoryId?, occurredOn?, note? })`: `occurredOn` defaults to `today()` read once. Validation order: amount, note, date format, future, wallet (found, active, start), category (found, live, not archived). `kind` always comes from the stored category.

Expo dev build: `expo-haptics` is a native module that the current EAS development build lacks, so `lightImpact()` must degrade to a no-op there (lazy, guarded require) until the next dev build.

## Verification

**Commands:**
- `npm run typecheck && npm run lint && npm test && npm run check:deps && npm run check:locales && npm run check:migrations && npm run check:icons && npm run check:gates` -- expected: all exit 0

**Manual checks (if no CLI):**
- Android emulator: the three-tap flow via adb taps on the testIDs; screenshots of Home (empty and with the add-button), the sheet (VND, light and dark, font scale 1.3), and the toast, reviewed by `impeccable-finish-reviewer`.
