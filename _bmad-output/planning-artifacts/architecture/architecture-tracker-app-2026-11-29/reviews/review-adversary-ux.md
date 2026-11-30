---
review-of: ../ARCHITECTURE-SPINE.md
lens: adversary (two compliant units, one incompatible system) + UX reconcile
sources-checked:
  - ../../../ux-designs/ux-tracker-app-2026-11-29/DESIGN.md
  - ../../../ux-designs/ux-tracker-app-2026-11-29/EXPERIENCE.md
date: 2026-11-30
reviewer: adversarial architecture review (UX seams)
---

# Adversarial Review (UX seams): Trabit v1 Architecture Spine

## Verdict

**Revise before epics.** The 2026-11-29 holes (H1–H14) are closed. But the amendment that made the UX spines `sources` added behavior the ADs do not cover, and the spine's Deferred row says that behavior "do[es] not cause cross-unit divergence at this altitude". This review shows it does. The UX spines add four new kinds of state mutation: undo-after-delete, implicit category fallback, inline creation of a category, and setup-time wallet creation. They also add three new shared shapes: a mixed entry/transfer feed with day totals, compact money strings, and survey card state. Each one lets two units that follow every AD to the letter still build things that don't fit together.

I found **16 holes: 1 critical, 7 high, 6 medium and 2 low**, plus **9 explicit contradictions** between the spine and the UX spines (Part 2). None needs a paradigm change. Every hole closes with a tightened AD or a short new one (proposed AD-21 to AD-23).

Method: same as `review-adversary.md`. For each hole there are two units one level down (stories or parallel agents), each obeying every AD literally, then the incompatibility, then the closing rule.

---

## Summary table

| # | Hole | Severity | Closing rule (short) |
| --- | --- | --- | --- |
| U1 | Delete and Undo: transfer tombstone contradicts AD-17; undo has two possible implementations; wallets and categories are hard-deleted while tombstoned rows still reference them | Critical | Rewrite AD-17 as "Tombstoned aggregates and restore" |
| U2 | The "archived wallets hold 0" invariant can be broken after archiving; `lastWalletId` can point at an archived or deleted wallet | High | Tighten AD-6 and AD-9 |
| U3 | "Khác" fallback has two representations; editing an entry whose category is archived re-categorizes it silently | High | Tighten AD-10 |
| U4 | Home has no owner module: one aggregate query vs. a mixed entry/transfer feed, day totals and the survey card | High | New AD-21 "Shell surfaces and the feed contract"; tighten AD-14 |
| U5 | First launch: default wallet creation, currency lock and setup completion have no owner | High | Tighten AD-18; new `completeSetup` command |
| U6 | App lock: privacy-cover scope, a lock-out when device auth is removed, an `inactive` re-lock loop, and the first frame before the setting loads | High | Tighten AD-13 |
| U7 | Survey: free-text "Khác" vs the wire contract; the choice is not persisted; dismissal and N-day trigger state have no keys | High | Tighten AD-11 |
| U8 | Sticky date: transfer sheet sharing, edit mode, Day-detail "+", write-on-select vs write-on-save, midnight while in the foreground | High | Tighten AD-7 |
| U9 | Decimal currencies: `parseMoney` input form, locale separators, and the digit cap | Medium | Tighten AD-5 |
| U10 | Compact formatting (`35k`, `1,2tr`) and spoken amounts have no single function | Medium | Tighten AD-12 |
| U11 | Inline category creation: commit timing, and uniqueness against i18n-labelled defaults | Medium | Tighten AD-10 |
| U12 | Calendar "empty day" range: unbounded past vs. the earliest `start_date` | Medium | Tighten AD-6 (Logged day / Trackable range) |
| U13 | Editing a wallet's `start_date` after entries exist; future-dated entries | Medium | Tighten AD-6 and AD-7 |
| U14 | Persisted UI preferences (calendar view, theme, language, lock) vs AD-9 "ephemeral never persisted" | Medium | Tighten AD-9 settings bullet with a key registry |
| U15 | Wallet type and default wallet label: stored literal vs i18n key | Low | Tighten AD-3/AD-10 (stable enum keys) |
| U16 | Negative opening balance allowed by AD-5 but impossible to enter in the UX | Low | Decide; record in AD-5 or UX |

---

## Part 1: Adversary findings

### U1: Delete and Undo have no single model (Critical)

UX: "Swipe left → delete with Undo toast (no confirm dialog), for entries and transfers alike." "toast: 2s; carries Undo for deletes". "Wallet or category with no entries: delete with confirm-dialog."

**U1a: transfer tombstone.**
- **Unit A (transfers story)** follows AD-4: `fin_transfer` has `deleted_at`, and `deleteTransfer` sets it.
- **Unit B (sync-readiness / lint story)** follows AD-17 literally: "The core `entry` row is the **only** tombstone (`deleted_at`)". It removes `fin_transfer.deleted_at` and hard-deletes transfers, or adds a lint rule against `deleted_at` outside `entry`.
- **Incompatibility:** the two ADs contradict each other. Whichever one an agent reads last wins.

**U1b: how Undo is built.**
- **Unit A (entry-row swipe)** keeps the row hidden in zustand and commits `deleteEntry` only when the 2 s toast expires. AD-9 allows ephemeral UI state, and nothing is persisted.
- **Unit B (Day detail / Wallet detail)** calls `deleteEntry` right away (tombstone). On Undo it calls `logEntry` with the snapshot, which creates a new UUIDv7 and a new `created_at`.
- **Unit C** calls `deleteEntry` right away. On Undo it adds a `restoreEntry` command that clears `deleted_at`.
- **Incompatibility:**
  - Unit A loses the delete if the app is killed or backgrounded inside the 2 s window. The lock cover then shows, the toast unmounts, and the timer dies.
  - Unit A's hidden row is still in every live query, so Home figures, the day-cell and the Overview disagree for 2 s.
  - Unit B changes identity, which breaks the sync story in the Deferred row (a resurrected row arrives as a new insert next to a tombstone) and any open edit sheet or navigation param that holds the old id.
  - Only Unit C is safe, and no AD requires it.

**U1c: hard delete of wallets and categories.**
- **Unit A (Categories screen)** follows AD-10 "A category that any **live** entry references is archived, never deleted". A category whose only entries are tombstoned counts as unreferenced, so it is hard-deleted.
- **Unit B (Undo)** restores a tombstoned entry whose `fin_entry.category_id` now points nowhere. That is an FK failure, or a dangling join that drops the entry from the ranking.
- Wallets are worse. No AD allows a wallet delete at all (AD-6 only allows archive), yet the UX deletes wallets "with no entries". A wallet that has only transfers counts as having "no entries", so its delete orphans `fin_transfer` rows. Hard deletes also leave no tombstone for the future sync.

**Closing rule: rewrite AD-17 as "Tombstoned aggregates and restore".**
- The tombstoned aggregates are the core `entry` (which owns its `fin_entry` extension), `fin_transfer`, `fin_wallet` and `fin_category`. Each carries `deleted_at`, an additive column for wallet and category. Extension rows (`fin_entry`) never carry one. Nothing is hard-deleted in v1.
- Delete is immediate: `deleteEntry` and `deleteTransfer` set `deleted_at` and bump `updated_at` in one transaction. No delayed commit and no hide-then-commit in UI state.
- Undo calls `restoreEntry(id)` or `restoreTransfer(id)`. Each clears `deleted_at`, bumps `updated_at`, keeps the id, and re-runs the same validation as an edit: wallet active, `start_date`, and U2's archived rule. If validation fails, it returns `{ok:false, code}` and the toast says so. A restore never re-inserts.
- `deleteWallet` and `deleteCategory` are allowed only when **no row, live or tombstoned**, references them (`fin_entry`, `fin_transfer`). Otherwise the only option is archive. The UX copy "no entries" means "never used".
- Repository helpers exclude tombstoned rows of all four tables.

---

### U2: The archived-wallet invariant and the last-used wallet (High)

UX Glossary: "archived wallets always hold 0". AD-6 checks the balance only at archive time. AD-9: "Finance keeps the last-used wallet, preselected for CAP-1, in `finance.lastWalletId`."

- **Unit A (Wallet detail / Home list edit)** opens a 2-month-old entry from an archived wallet (Category entries still lists it) and changes its amount, or swipe-deletes it, or restores it with Undo. No AD says commands check whether the wallet is archived, so the archived wallet now holds −35.000 ₫.
- **Unit B (Money left query)** follows the glossary and sums only non-archived wallets, which is equivalent when archived wallets hold 0. **Unit C (Wallets total)** sums all wallets, as AD-6 says. The two headline figures now differ by 35.000 ₫. The wallet is hidden in a collapsed section, so the user cannot find the money.
- **Unit D (entry sheet)** preselects `finance.lastWalletId` literally, and that wallet was archived yesterday, so the entry lands in an archived wallet. **Unit E (transfer sheet)** filters out archived wallets and falls back to the first wallet. The entry sheet and transfer sheet then show different defaults, and if the wallet has been deleted, Unit D shows a blank selector with a hidden selector (single wallet).
- **Unit F** writes `lastWalletId` from the UI after save, as a separate write. **Unit G** writes it inside `logEntry`. With Unit F, a failed or skipped write leaves the setting stale. It is also unclear whether a transfer or an edit updates it.

**Closing rule: tighten AD-6 and AD-9.**
- AD-6: "An archived wallet's balance is always 0. Any command that would change it is rejected with `finance.walletArchived`: create, edit, delete or restore of an entry or transfer that touches the wallet, and an opening-balance edit. Unarchive first. Money left and the Wallets total are the same domain function, summing all non-deleted wallets."
  - Alternative: auto-unarchive. Pick one; the UX hint must match.
- AD-9: "The default wallet comes only from finance `domain/resolveDefaultWallet(wallets, lastWalletId)`: the last-used wallet if it is active, otherwise the oldest active wallet. `lastWalletId` is written only by `logEntry`, in its own transaction (not by edits or transfers)." The entry sheet and the transfer "From" field both call it.

---

### U3: The "Khác" fallback and archived categories in edit mode (High)

UX: "Category defaults to none: saving without one files as 'Khác / Other' (expense)." "'Khác' cannot be archived or deleted." "Archived category: hidden from the category-chip grid".

- **Unit A (entry sheet)** looks up the seeded "Khác" by key in the UI and passes its id to `logEntry`.
- **Unit B (`logEntry` command)** accepts `categoryId: null` and stores `fin_entry.category_id = NULL`, `kind = 'expense'`, `subject_key = NULL`. AD-17's "re-derive kind and subject_key from the current category" has no category to derive from, so it hard-codes expense.
- **Unit C (Overview ranking)** groups by `category_id` and labels NULL as "Khác". Now two "Khác" rows show in the ranking: the seeded one and the NULL group. A future goal on `subject_key = <Khác id>` misses every NULL entry.
- **Edit mode:**
  - **Unit D (edit sheet)** renders the chip grid without archived categories. The entry's own category is archived, so no chip is selected, and the user changes only the amount. A sheet that says "no category means Khác" sends `categoryId: null`, and the entry is **silently re-categorized** to Khác (or to NULL).
  - **Unit E** keeps the original id when nothing is selected.
- **Guard ownership:** "Khác cannot be archived or deleted" is enforced by **Unit F (Categories screen)**, which hides the buttons. **Unit G (`archiveCategory` command)** has no such check. Nothing stops a future caller.

**Closing rule: tighten AD-10.**
- "`fin_entry.category_id` is NOT NULL. A seeded category with key `other` (kind `expense`) is the fallback. `logEntry` (the command, not the UI) resolves an absent `categoryId` to `other`."
- "`archiveCategory`, `deleteCategory` and kind changes on `other` are rejected in `domain/`."
- "Edit commands treat an absent `categoryId` as *unchanged*. The edit sheet always shows the entry's current category, including an archived one, as selected."
- "The chip grid lists active categories plus the entry's current category."

---

### U4: Home has no owner module; the feed and day totals are unspecified (High)

UX: Home shows "headline figures …, add-button, recent entries grouped by day", a transfer row is in that list ("a transfer row opens transfer-sheet in edit mode"), day-group-header shows a "day total", the survey-card sits on Home, and Home "becomes the multi-tracker 'Today' surface later". AD-14: "The home screen renders from one aggregate query." AD-2: "Tracker modules never import each other", and `ui/` may import only "own `app/`, `src/ui`, `platform/…`".

**U4a: survey card placement.**
- **Unit A** puts Home in `trackers/finance/ui`. To show the survey card it must import `survey/ui` or `survey/app`, which AD-2 forbids, so it reads `survey.*` settings itself and duplicates the card logic.
- **Unit B** composes Home in `app/(tabs)/index.tsx`, which can import both module UIs because routes are thin.
- **Result:** two owners of the survey card's visibility rule.

**U4b: the query count.**
- **Unit A** writes one raw `sql` CTE that unions `entry ⋈ fin_entry` with `fin_transfer` and returns the headline figures plus rows.
  - drizzle's `useLiveQuery` re-runs on changes to the tables it detects in a query-builder query. A raw `sql` query may not be tracked [verify on drizzle 0.45 + expo-sqlite 58], so Home goes stale after a save.
- **Unit B** satisfies "one aggregate query" for the figures only, and runs separate list queries.

**U4c: the row shape.** The Home, Day detail, Category entries and Wallet detail lists each invent their own row type. Home's union carries `{walletName}` and Wallet detail's carries a signed delta. Then `entry-row`, one shared component in `src/ui`, receives four shapes.

**U4d: day total.**
- **Unit A (Home)** computes the day-group total in JS over the visible "recent" page of N rows, so a day cut off by the limit shows a partial total.
- **Unit B (Day detail)** sums in SQL over the whole day.
- Flow 8 shows the day total as 85k → 100k for expenses only. Neither AD-6 nor the UX says whether income is netted or whether transfers count.
- **Result:** Home's group header and Day detail disagree for the same date.

**Closing rule: new AD-21 "Shell surfaces and the feed contract"; tighten AD-14 and AD-6.**
- Shell surfaces (Home, Settings) are composed in `app/` routes. A route may import several modules' `ui/` and place their widgets in slots. Modules never import each other.
- `finance/app` exports one `FeedRow` discriminated union, `{type:'entry', …} | {type:'transfer', …}`, and one `groupByDay(rows)`. Every list (Home, Day detail, Category entries, Wallet detail) uses them.
- AD-6 adds a row: "**Day total** = the sum of `expense` entries on that `occurred_on`. Transfers and income are excluded." Otherwise state "net" explicitly. It is always computed over every entry of that day, never over a page of rows.
- The Home feed window is bounded by days (for example the last 7 logged days), never by a row count.
- AD-14: "one aggregate query" means one `useHomeData()` hook built with the drizzle query builder, so live-query table tracking covers `entry`, `fin_entry`, `fin_transfer` and `fin_wallet`. No raw `sql` in live queries.

---

### U5: First launch, the default wallet and the currency lock (High)

UX: step 1 picks language and currency, step 2 sets an optional opening balance, and "'Bỏ qua' on step 2 creates a 'Tiền mặt' wallet with 0 balance". AD-5: currency "locked once any wallet exists". AD-18: `ensureSeeded(tx)` upserts "default data" at startup.

- **Unit A (finance seeding)** sees "Tiền mặt" as default data and adds the Cash wallet to `ensureSeeded`, which runs at startup after migrations. The wallet exists before step 1 renders, so the currency is locked before the user picks it, and the setup screen's currency picker fails `finance.currencyLocked`.
- **Unit B (setup flow)** writes `core.currency` on "Tiếp", then creates the wallet on "Xong" or "Bỏ qua". If the app is killed between the steps, the currency is set and no wallet exists.
  - If "first launch" is detected by "no wallet", setup re-runs (acceptable).
  - If it is detected by "`core.currency` set", setup never re-runs and the user has zero wallets, a state the UX never designs ("wallet-selector hidden when only one wallet exists" assumes at least one).
- **Unit C** stores the wallet name as the literal "Tiền mặt". The user then switches to English and sees Vietnamese (see U15).

**Closing rule: tighten AD-18 and AD-5.**
- "`ensureSeeded` never creates wallets."
- "`core/app` + `finance/app` expose one command, `completeSetup({language, currency, cashOpeningBalance, cashStartDate})`. In one transaction it writes `core.language`, `core.currency`, the Cash wallet (stable key `cash`) and `core.setupDoneAt`."
- "The first-launch route shows if and only if `core.setupDoneAt` is absent. Nothing before it persists anything."

---

### U6: App lock (High)

UX: lock-screen "Locks on cold open and on every return to the foreground". "With app lock on, the app content is hidden in the OS app switcher". "If the phone no longer has any passcode or biometric, app lock turns itself off and a toast explains why." AD-13: "A privacy cover renders on `AppState` inactive or background. On Android the window is marked secure".

**U6a: cover scope.**
- **Unit A** reads AD-13's second bullet as unconditional. It always shows the cover and always sets `FLAG_SECURE`, which blocks screenshots for every user, including users with lock off.
- **Unit B** shows the cover only when lock is on, as the UX says.
- **Result:** the platform behavior differs depending on which reading the agent takes.

**U6b: re-lock loop.**
- **Unit A (lock gate)** re-locks on any transition back to `active`.
- On iOS, the Face ID sheet makes the app `inactive`. Some Android BiometricPrompt implementations send `background`.
- **Result:** a successful unlock returns to `active`, which triggers the lock again, and the user is in an infinite prompt loop.

**U6c: device auth removed.**
- **Unit A** follows AD-13: `authenticateAsync` fails with `not_enrolled` or `passcode_not_set`, and the gate stays closed with "Mở khóa".
- **Result:** the user is **permanently locked out of their only copy of their data**. There is no backup (AD-20) and no PIN (AD-13).
- The UX auto-off rule exists, but no AD names its owner or when it runs.

**U6d: first frame before the setting loads.**
- **Unit A** reads `core.lockEnabled` through a `useLiveQuery` settings hook, which is async on its first render.
- **Result:** Home renders for one frame before the gate mounts, so finance data shows before unlock.

**Closing rule: tighten AD-13.**
- "The cover and `FLAG_SECURE` apply only while lock is on."
- "Re-lock is triggered only by `background → active` with no authentication in flight. `inactive` alone shows the cover but never re-locks."
- "Before prompting, the gate checks enrolment (`getEnrolledLevelAsync`/`isEnrolledAsync`). If none is enrolled, it turns lock off through a core command, unblocks, and shows the toast."
- "The root layout renders nothing until the lock setting has resolved." The settings port offers a synchronous read for `core.lockEnabled`; `openDatabaseSync` allows it.

---

### U7: Survey state and payload (High)

UX: vote-form "Single choice from the tracker list … + 'Khác' free text". "After submit, shows the user's choice". "Settings → Vote shows the choice". survey-card "`×` dismisses it for good". "a one-time card on Home after N days". AD-11: "body `{surveyId, choice}` and nothing else", "It stores counts only", "sets `survey.voted.<surveyId>` only after a `204`".

- **Unit A (vote form)** sends `choice: "Học tiếng Nhật với bạn gái"`, which is valid under AD-11 because it is `{surveyId, choice}`.
- **Unit B (worker)** stores counts keyed by `choice`. Free text becomes an unbounded key space that can hold personal data, and it breaks the "counts only" and "not linked to identity" claims on the store privacy labels.
- **Unit C (Settings → Vote)** needs the user's choice after submit, but only `survey.voted.<id>` exists. It shows "Đã bình chọn" without the choice, or stores the choice under an ad-hoc key that **Unit D (Home card)** doesn't know about.
- **Unit E (card trigger)** computes "N days" as days since install and needs an install date that nobody writes. **Unit F** computes logged days, which needs finance data that `survey/` cannot import (AD-2). The dismissal flag key is also unnamed.

**Closing rule: tighten AD-11.**
- "`choice` is an option id from the bundled list, validated by the worker against a server copy of that list."
- "'Khác' is sent as `other` with no text. Free text, if kept, never leaves the device." Alternatively, drop free text in the UX.
- "Survey keys: `survey.voted.<id>`, `survey.choice.<id>` (written after `204`) and `survey.cardDismissed.<id>`."
- "The trigger uses `core.installedOn`, written once by `completeSetup` (U5). Survey never reads tracker data."

---

### U8: Sticky date ownership (High)

AD-7: "The sticky date (CAP-2) has one owner, the finance entry store." UX: transfer-sheet "date chips (same sticky rule as the entry sheet)". date-banner "Shown on Home and Calendar". day-cell "Entry sheet with that date preset (and made sticky)". Day detail "'+' preset to that date" (sticky is not stated). Edit mode is not covered.

- **Unit A (transfer sheet)** reads "same sticky *rule*" and keeps its own sticky date in a transfer store, because AD-7 names the *entry* store.
- **Unit B (date-banner)** reads only the entry store.
- **Result:** after a backfilled transfer on Saturday, the transfer sheet says Saturday and the banner says nothing.
- **Unit C (edit mode)** loads the edited entry's date into the store. Fixing an entry from 3 weeks ago (Flow 8) makes that date sticky. The next quick log from Home (Flow 2) silently lands 3 weeks back. The banner shows it, but Flow 2 counts taps.
- **Unit D (day-cell)** writes the sticky date on tap, even if the user then dismisses without saving. **Unit E** writes it only on save. The banner appears or doesn't depending on the unit.
- **Unit F** resets only on "foreground on a new day", per AD-7. The app stays in the foreground across midnight, so the stored "today" is now yesterday, and `calendar.today()`-driven queries (Spent this month, month-switcher bound) go stale until the next relaunch.

**Closing rule: tighten AD-7.**
- "One store, `finance/ui/sticky-date`, is read by the entry sheet, transfer sheet and date-banner."
- "Writers: a date-chip or inline-picker select in **create** mode, a day-cell tap, Day-detail '+', 'Về hôm nay', and the reset. A write happens on select, not on save."
- "Edit mode copies the row's date into its draft and never reads or writes the sticky store."
- "`core/domain/calendar` exposes `onDayChange` (AppState foreground plus a midnight timer). The sticky reset and every 'current month' query subscribe to it."

---

### U9: Decimal currencies and parsing (Medium)

UX: "`000` appends three zeros (zero-decimal currencies only)". "the decimal key appears instead, accepts one separator, and allows at most the currency's number of decimals". "Max 12 digits. Live-formats the amount with grouping." The separator is "`,` or `.` per locale". AD-5: "Turning typed input into minor units goes only through `platform/format.parseMoney`."

- **Unit A (entry numpad)** keeps the live-formatted display string ("1.250,5" in vi) and calls `parseMoney(display, locale)`.
- **Unit B (wallet-form / setup numpad)** keeps a canonical buffer `"1250.5"` and calls `parseMoney(buffer)`.
- **Result:** both go "only through parseMoney", yet the signature is ambiguous. `"1.250"` is 1250 in vi and 1.25 in en. If the language is switched mid-draft (Settings is reachable while a draft lives in zustand), Unit A re-parses with the other locale.
- **"Max 12 digits":** Unit A counts integer digits and Unit B counts all digits. With exponent 3 (KWD), the stored maxima differ by 1000×, and a domain check that one unit applies the other doesn't.

**Closing rule: tighten AD-5.**
- "One numpad state machine, `src/ui/amount-pad` with its pure reducer in `platform/format`, holds a canonical buffer `{int: string, frac: string}`."
- "`parseMoney(buffer, exponent)` never parses a localized display string."
- "`MAX_AMOUNT_MINOR` (12 significant digits including fraction) lives in finance `domain/`, and commands check it."
- All three numpads (entry, transfer, wallet/setup) use it.

---

### U10: Compact and spoken money formatting (Medium)

DESIGN: "The compact form (`35k`, `1,2tr`, `$1.2k`) appears only on chart labels and calendar cells". EXPERIENCE: "Amounts read with sign and currency ('chi 35.000 đồng')". AD-12: "Money and dates are formatted only through `platform/format` (`Intl`, …)".

- **Unit A (calendar day-cell)** uses `Intl.NumberFormat(locale, {notation:'compact'})`, which follows AD-12. For vi, CLDR gives "35 N" / "1,2 Tr", not "35k" / "1,2tr". Hermes's `Intl` compact support also varies by platform [verify].
- **Unit B (trend-chart, lazy chunk)** hand-rolls `k`/`tr` inside the gifted-charts `formatYLabel` in `finance/ui`.
- **Result:** the Calendar and Overview show the same day as "35 N" and "35k".
- **Accessibility labels:** a third unit builds "chi 35.000 đồng" by string concatenation, which skips `platform/format`.
- **Sign glyph:** U+2212 vs a hyphen differs per unit.

**Closing rule: tighten AD-12.**
- "`platform/format` exports exactly `formatMoney(minor, {variant: 'full'|'compact'|'spoken', sign: 'none'|'income'|'expense'|'transfer'})` and `formatDate(date, variant)`."
- "Compact suffixes come from an explicit per-locale table in `platform/format`, not from `Intl` compact notation."
- "The sign glyph is U+2212."
- "Chart label formatters and accessibility labels call this function."
- A unit test pins `35000 → '35k'` and `1200000 → '1,2tr'` (vi) per locale.

---

### U11: Inline category creation (Medium)

UX: "Last chip '+ Mới' creates a category inline (name + income/expense), then selects it". Flow 2 says "the new category is saved, selected". category-editor "name (required, unique)". AD-10: a default label "comes from i18n `finance.category.<key>` unless the user renames it".

- **Unit A** commits `createCategory` immediately.
- **Unit B** keeps the new category in the entry draft and creates it inside `logEntry` (`newCategory?: {...}`). If the user discards the entry, Unit B loses the category, and Unit A keeps it.
- **Result:** two `logEntry` signatures.
- **Uniqueness:**
  - **Unit C** enforces it with a DB unique index on `label`. Defaults have `label = NULL`, so "Ăn uống" can be created a second time.
  - **Unit D** checks resolved labels in the current locale. The user creates "Food" while in vi, switches to en, and now sees two "Food" chips.

**Closing rule: tighten AD-10.**
- "Inline '+ Mới' commits `createCategory` immediately (the UX says 'saved'). `logEntry` only takes `categoryId`."
- "Uniqueness is a domain check, per kind and case-insensitive, against the resolved labels of every active category in **both** locales."

---

### U12: The Calendar "empty day" range (Medium)

UX: "Past days, or today, with no entries or transfers show the empty-day marker", the summary "3 ngày chưa ghi trong tuần này", and the voice example "Hôm qua chưa có khoản nào". AD-6 defines a logged day, not the range in which an unlogged day counts.

- **Unit A (grid)** marks every past day without data, including the months before install.
- **Unit B (summary counter)** counts from the earliest wallet `start_date`.
- **Result:** a new user's first week reads "7 ngày chưa ghi" on the grid but "1" in the summary, and the "never framed as failure" posture breaks.

**Closing rule: AD-6 adds "Trackable range = [min active-wallet `start_date`, `calendar.today()`]. Only days inside it can be 'unlogged'." This is one domain function used by the grid, the summary and any prompt.

---

### U13: Editing `start_date` and future dates (Medium)

AD-6: "Commands reject entries and transfers dated earlier". UX wallet-form edits the start date, and "future dates disabled" appears only in the picker.

- **`updateWallet`:** **Unit A** allows moving `start_date` later than existing entries, which leaves rows the creation rule would reject. **Unit B** rejects it. Undo restore (U1) re-validates against the new date and fails.
- **Future dates:** **Unit C (picker)** disables future dates. **Unit D (`logEntry`)** doesn't check them. A clock or timezone change produces an entry dated tomorrow, which counts in "Spent this month" but sits on an inert future cell that can't be tapped or edited from the Calendar.

**Closing rule:**
- AD-6: "`updateWallet` rejects a `start_date` later than the earliest live entry or transfer of that wallet (`finance.startAfterEntries`)."
- AD-7: "Commands reject `occurred_on > calendar.today()`."

---

### U14: Persisted UI preferences vs "ephemeral never persisted" (Medium)

UX: view-toggle "remembers the last choice". Theme "override in Settings". Language switch and app lock are settings too. AD-9: "Ephemeral UI state … lives in zustand and is never persisted."

- **Unit A** treats the calendar view as ephemeral UI state, keeps it in zustand, and loses it on restart.
- **Unit B** persists it with `AsyncStorage`, which is a second persistence path (and not on the deps allowlist).
- **Unit C** stores it under `finance.calendarView` and **Unit D** under `core.calendarView`, so they collide or diverge.

**Closing rule: AD-9 adds a key registry in `core/domain/settings-keys.ts` that lists every key with its owner: `core.language`, `core.theme`, `core.currency`, `core.lockEnabled`, `core.setupDoneAt`, `core.installedOn`, `finance.lastWalletId`, `finance.calendarView`, and the `survey.*` keys (U7). Settings is the only persistence outside module tables. No AsyncStorage or MMKV.

---

### U15: Wallet type and default-wallet label (Low)

UX: wallet type is one of "Tiền mặt · Ngân hàng · Ví điện tử", and the default wallet is "Tiền mặt". AD-3 lists `fin_wallet` columns "incl." with no `type`, `name` or `key`.

- **Unit A** stores `type = 'Ngân hàng'`, the label.
- **Unit B** stores `type = 'bank'`.
- The default wallet's name is stored as a literal and doesn't follow the language (see U5).

**Closing rule: AD-3 / AD-10:**
- "`fin_wallet.type` ∈ `cash|bank|ewallet`, labels from `finance.walletType.<type>`."
- "The seeded Cash wallet has `key='cash'`, and its name resolves like default categories: i18n unless renamed."

---

### U16: Negative opening balance (Low)

AD-5: "`opening_balance` is signed and may be 0". The UX numpad has no minus key, and "opening balance (default 0)" offers no way to enter a negative value.
- No two units actually clash here. The model allows credit or overdraft wallets, but the UI cannot create them, so a later story will add a sign toggle ad hoc.
- **Fix:** decide now. Either the UX adds a `±` key on the wallet-form numpad only, or AD-5 says "≥ 0 in v1".

---

## Part 2: Reconcile (UX behavior vs the spine)

### 2a. Explicit contradictions (both quotes)

| # | Spine says | UX says | Resolution |
| --- | --- | --- | --- |
| C1 | AD-17: "The core `entry` row is the only tombstone (`deleted_at`)." (AD-4 also gives `fin_transfer` a `deleted_at`, so the spine contradicts itself.) | EXPERIENCE entry-row: "Swipe left → delete with Undo toast … for entries and transfers alike." | U1: list the tombstoned aggregates explicitly. |
| C2 | AD-10: "A category that any **live** entry references is archived, never deleted." AD-6 gives wallets archive only, and no delete rule. | EXPERIENCE State Patterns: "Wallet or category with no entries: delete with confirm-dialog." | U1c: "never referenced, including tombstones" → delete (tombstone). Otherwise archive. |
| C3 | AD-11: "body `{surveyId, choice}` and nothing else"; the worker "stores counts only". | EXPERIENCE vote-form: "+ 'Khác' free text `[ASSUMPTION]`". | U7: the choice is an option id, and free text never leaves the device. |
| C4 | AD-13: "A privacy cover renders on `AppState` inactive or background. On Android the window is marked secure" (unconditional as written). | EXPERIENCE Privacy & Trust: "With app lock on, the app content is hidden in the OS app switcher". | U6a: scope it to lock on. |
| C5 | AD-13: "The lock cannot be turned on when the device has no passcode or biometric enrolled." (The spine says nothing after enabling.) | EXPERIENCE: "If the phone no longer has any passcode or biometric, app lock turns itself off and a toast explains why". | U6c: the gate checks enrolment and disables lock through a command. |
| C6 | AD-7: "The sticky date (CAP-2) has one owner, the **finance entry store**." | EXPERIENCE transfer-sheet: "date chips (same sticky rule as the entry sheet)". | U8: one store shared by both sheets and the banner. |
| C7 | AD-14: "The home screen renders from one aggregate query." AD-2: "Tracker modules never import each other." | EXPERIENCE IA: Home = headline figures + "recent entries grouped by day" (with transfers and day totals) + the survey-card (a survey module widget). | U4: Home is composed in `app/`, and "one query" is redefined as one hook. |
| C8 | AD-12: "Money and dates are formatted only through `platform/format` (`Intl`, …)". | DESIGN: "The compact form (`35k`, `1,2tr`, `$1.2k`)". `Intl` compact for vi yields "35 N" / "1,2 Tr". | U10: an explicit compact table inside `platform/format`. |
| C9 | Spine Deferred: "Visual design tokens, chart styling, and screen behavior … do not cause cross-unit divergence at this altitude." | The behaviors above (undo, Khác fallback, inline category, sticky sharing, survey card, auto lock-off). | Narrow the Deferred row to *visual tokens and chart styling*. Screen behavior that mutates state or defines a shared figure is governed by ADs (U1–U14). |

Minor tension, not a hard contradiction:
- **Glossary vs AD-6.** The Glossary says "archived wallets always hold 0". The spine enforces 0 only at the moment of archiving (U2).
- **AD-9 vs view-toggle.** AD-9 says "Ephemeral UI state … never persisted". The view-toggle "remembers the last choice" (U14).
- **AD-5 vs wallet-form.** AD-5 says "`opening_balance` is signed". The numpad has no sign key (U16).

### 2b. UX behaviors that need an invariant the spine lacks

| UX behavior (source) | Missing invariant | Hole |
| --- | --- | --- |
| Undo toast for entry and transfer deletes (EXPERIENCE toast, entry-row) | `restoreEntry` / `restoreTransfer`, same id, re-validated; no delayed commit | U1 |
| Transfer edit/delete from any list (entry-row) | `editTransfer` re-validates wallets differ, `start_date`, archived; `FeedRow` union | U1, U2, U4 |
| Saving with no category → "Khác" (entry-sheet) | NOT NULL `category_id`; command-side fallback to key `other`; `other` immutable | U3 |
| "Khác" cannot be archived/deleted (State Patterns) | Domain guard, not UI | U3 |
| Archived category hidden from chips but past entries keep it (State Patterns) | Edit treats absent category as unchanged; current category always selectable | U3 |
| "+ Mới" inline category (category-chip, Flow 2) | Commit timing; per-kind, cross-locale uniqueness | U11 |
| Archive only at 0; archived hidden from selectors; "Bỏ lưu trữ" (State Patterns) | Archived balance stays 0 under later edits; `resolveDefaultWallet` | U2 |
| Last-used wallet preselected; selector hidden with one wallet (wallet-selector) | Who writes `lastWalletId`; fallback when archived or deleted | U2 |
| Delete wallet/category "with no entries" (State Patterns, confirm-dialog) | Reference rule incl. tombstones and transfers; wallet/category tombstones | U1 |
| Wallet-form edits opening balance and start date (wallet-form) | `start_date` move rule; opening-balance edit on an archived wallet | U2, U13 |
| Date-banner on Home and Calendar; sticky across entry and transfer sheets; day-cell / Day-detail "+" presets (date-banner, date-chip, day-cell) | One store, an explicit writer list, edit mode excluded, `onDayChange` | U8 |
| Future days disabled (date-picker-inline) | Command-side `occurred_on ≤ today` | U13 |
| Empty-day markers and "N ngày chưa ghi" summary (State Patterns) | Trackable range | U12 |
| Day-group-header and Day detail "day total" (DESIGN day-group-header, Flow 8) | Day-total definition in AD-6 | U4 |
| Home recent list grouped by day, with transfers (IA) | Feed window by days; one `FeedRow` and `groupByDay` | U4 |
| Survey card shown once after N days; `×` dismisses for good; disappears after vote (survey-card) | Keys `survey.cardDismissed.*`, `core.installedOn`; Home composition in `app/` | U4, U7 |
| Vote shows the user's choice after submit (vote-form, Flow 6) | `survey.choice.<id>` | U7 |
| Vote "Khác" free text (vote-form) | Must not egress, or must be removed | U7 |
| First launch: language and currency, then optional Cash wallet; "Bỏ qua" creates a 0-balance wallet (setup-step, State Patterns) | `completeSetup` single transaction; `core.setupDoneAt`; `ensureSeeded` never makes wallets | U5 |
| Currency read-only after setup (IA Settings) | Consistent with AD-5 only if setup always creates the wallet atomically | U5 |
| Lock on cold open and every foreground return (lock-screen) | Re-lock only on `background → active` with no auth in flight | U6 |
| Lock auto-off when device auth removed (State Patterns) | Enrolment check at the gate; disable via a command | U6 |
| App switcher shows blank paper with lock on (Privacy & Trust) | Cover/`FLAG_SECURE` scoped to lock on; no frame before the lock setting resolves | U6 |
| Numpad: `000` vs decimal key, one separator, ≤ exponent decimals, max 12 digits (numpad-key) | Canonical buffer, `parseMoney(buffer, exponent)`, `MAX_AMOUNT_MINOR` | U9 |
| Compact amounts on cells and charts; spoken amounts (DESIGN Amount formatting, Accessibility) | `formatMoney` variants with an explicit compact table | U10 |
| Calendar view remembered; theme override (view-toggle, Foundation) | Settings key registry | U14 |
| Wallet type chips (wallet-form) | Enum keys, i18n labels; Cash wallet `key` | U15 |
| Note ≤ 100 chars (note-field) | Domain constant checked by the command (Low; fold into U9's domain constants) | — |
| "Local write fails → sheet stays open with input intact" (State Patterns) | Already satisfied by the Errors convention (`{ok:false, code}`) and the zustand draft. No new AD. | — |

### 2c. Already reconciled (no action)

- AD-12 language default: vi if the device locale is vi, else en. The UX matches.
- AD-10 kind fixed at creation. The UX category-editor matches.
- AD-6 "Logged day" includes transfers. The UX empty-day definition matches.
- AD-13 lock on cold start and foreground. The UX lock-screen matches (timing only; see U6 for the edge cases).
- AD-4 transfers excluded from spending and in-out bars. The UX in-out-bars and Flow 3 match.
- AD-5 currency locked once a wallet exists. Compatible with "read-only after setup" provided U5 is applied.

---

## Recommended spine edits (in order)

1. **AD-17 rewrite** (U1). Tombstoned aggregates = entry, fin_transfer, fin_wallet, fin_category. Immediate delete plus `restore*` commands. Delete-vs-archive is decided by any reference, including tombstones.
2. **AD-6 tighten** (U2, U4, U12, U13). Archived balance is immutable. Add "Day total" and "Trackable range" rows. Add the `start_date` move rule.
3. **AD-10 tighten** (U3, U11). NOT NULL category with fallback to `other`; `other` immutable; edit keeps the current category; inline create commits immediately; cross-locale uniqueness.
4. **New AD-21: shell surfaces and the feed contract** (U4). Home and Settings are composed in `app/`. Add `FeedRow` + `groupByDay`. AD-14's "one query" becomes one query-builder hook.
5. **AD-18 + `completeSetup`** (U5).
6. **AD-13 tighten** (U6).
7. **AD-11 tighten** (U7).
8. **AD-7 tighten** (U8). One shared sticky store with listed writers; edit mode excluded; `onDayChange`; no future dates.
9. **AD-5 / AD-12 tighten** (U9, U10). Canonical numpad buffer and `formatMoney` variants.
10. **AD-9 settings key registry** (U14). **AD-3 wallet `type`/`key`** (U15). **U16 decision.**
11. **Narrow the Deferred "screen behavior" row** (C9).

UX spine follow-ups this implies:
- Vote free text (C3/U7).
- Day-total definition (U4).
- Archived-wallet edit behavior, reject vs auto-unarchive (U2).
- Negative opening balance (U16).
- Whether Day-detail "+" is sticky (U8).
