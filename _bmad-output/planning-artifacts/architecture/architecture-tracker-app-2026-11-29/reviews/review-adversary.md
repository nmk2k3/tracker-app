---
review-of: ../ARCHITECTURE-SPINE.md
lens: adversary (two compliant units, one incompatible system)
date: 2026-11-29
reviewer: adversarial architecture review
---

# Adversarial Review — Trabit v1 Architecture Spine

## Verdict

The spine is well aimed and most ADs are concrete, but it does not hold up under this lens. The worst hole is in the paradigm itself. The import matrix, AD-3 (single-writer tables) and AD-9 (one transaction per command) together leave no legal way for the finance module to create an entry atomically or to read the `entry` table it depends on. Each unit that works around this will do so differently. Beyond that, ownership of the entry lifecycle, the identity of the finance tracker row, money edge values, the meaning of "today", parallel migration generation and the shared namespaces (setting keys, i18n keys, error codes) all leave room for two compliant units to diverge. I found 14 holes: 2 critical, 6 high, 5 medium and 1 low. Every one can be closed with a short new or tightened AD. None needs a change of paradigm.

Method: for each hole, two units one level down (epics, stories, or parallel agents), each obeying every AD literally, then the incompatibility, then the minimal closing rule.

---

## Summary table

| # | Hole | Severity | Closing rule (short) |
| --- | --- | --- | --- |
| H1 | No legal path for a cross-module atomic write or a cross-module read join | Critical | AD-16 Unit of work + read-only schema export |
| H2 | Entry lifecycle (delete / edit / re-categorise / `updated_at`) has two owners | Critical | AD-17 Entry aggregate lifecycle |
| H3 | Finance tracker row identity and seeding are unowned | High | AD-18 Tracker `module_key` + idempotent seeding |
| H4 | Money edge values: opening balance sign/zero, input parsing, currency-lock trigger | High | Tighten AD-5 |
| H5 | "Today", sticky-date representation and `start_date` inclusivity | High | Tighten AD-7, AD-6 |
| H6 | Parallel drizzle-kit migrations and cross-module FKs | High | Tighten Migrations convention |
| H7 | `entry.value` / `kind` semantics are finance-shaped in a "generic" core | High | AD-19 Primitive value contract |
| H8 | Home figure definitions ("money left", archived wallets, opening balance as entry) | High | AD-20 Canonical finance figures |
| H9 | `setting` key namespace and survey's missing persistence layer | Medium | Tighten AD-9 settings bullet |
| H10 | i18n key and error-code collisions | Medium | Tighten AD-12 + Errors convention |
| H11 | Seeded-category label precedence and archive semantics | Medium | Tighten AD-10, AD-8 |
| H12 | Sticky date vs grid preset: two writers of one ephemeral state | Medium | Tighten AD-9 ephemeral bullet |
| H13 | Privacy immutability for finance is unenforceable from core | Medium | Fold into AD-18 |
| H14 | App ↔ survey-worker payload contract is unspecified | Low | Tighten AD-11 |

---

## H1 — No legal path for a cross-module atomic write or read join (Critical)

**Unit A: Core epic (CAP-8).** Builds `core/app/createEntry(input)`. Per AD-9 it is a command, so it opens its own SQLite transaction and writes `entry` through `core/infra`. Per AD-3, only `core/infra` writes `entry`.

**Unit B: Finance entry epic (CAP-1).** Builds `trackers/finance/app/logEntry`. Per AD-9 it must be one transaction. The matrix lets `finance/app` import `core/app`, so it calls `createEntry` inside its own transaction and then writes `fin_entry` through `finance/infra`.

**Incompatibility.**
- expo-sqlite (`withTransactionAsync`) does not nest. Either the inner `BEGIN` fails or (with `withExclusiveTransactionAsync` on a separate connection) the inner write commits on its own. That gives an `entry` without a `fin_entry`, which is exactly the partial write AD-9 forbids.
- Read side: `finance/infra` may import only its own `domain/` and `platform/db`. It cannot import core's drizzle `entry` table, so it cannot write the wallet-balance join (`entry ⋈ fin_entry` + `fin_transfer`) in drizzle. Core cannot import finance, so core cannot host it either.
- So the AD-6 balance query and the AD-14 "one aggregate query" have no legal home. Unit B ends up writing raw SQL strings that name `entry` (invisible to typing and to ESLint). A Unit C instead runs two queries and merges them in JS. Both pass review, they have different performance and different `deleted_at` handling, and both break AD-14.

**Closing rule: new AD-16, Unit of work and cross-module reads.**
- `platform/db` exposes `runInTransaction(fn: (tx) => Promise<T>)`. Only the outermost `app/` command calls it.
- Every repository function and every core `app/` command that writes takes a `tx` argument and never opens a transaction itself. Core exposes `core/app` *operations* (`insertEntryTx(tx, …)`) separately from top-level *commands*.
- `core/infra/schema.ts` tables may be imported **read-only** by any tracker module's `infra/`, for FKs and joins. ESLint allows `import type`/table refs and bans `insert/update/delete` on them outside `core/infra`. Writing still has exactly one owner.

---

## H2 — Entry lifecycle has two owners (Critical)

**Unit A: Core epic.** Implements `deleteEntry(id)`, which sets `entry.deleted_at`. Repository helpers filter `entry.deleted_at IS NULL` (AD-8).

**Unit B: Finance edit/delete story.** AD-8 says "every row carries timestamps; user deletions set `deleted_at`", so `fin_entry` gets its own `deleted_at`. Finance deletes by setting `fin_entry.deleted_at`, and its queries filter on that column.

**Incompatibility.**
- A finance delete leaves `entry` alive. Core shared services (goals, spikes in AD-3) still count it, while the finance overview doesn't.
- A core delete leaves `fin_entry` alive, and the wallet balance still counts it if finance joins from `fin_entry`.
- **Re-categorise:** a finance edit moves an entry from "Salary" (income) to "Food" (expense). Finance owns `fin_entry.category_id` but cannot write `entry.kind` (AD-3), and AD-3 only says kind is copied "when the entry is created". The entry stays `income` while its category says `expense`. AD-10 closes this for edits to the category, but not for edits to the entry.
- **`updated_at`:** changing only the wallet bumps `fin_entry.updated_at` but not `entry.updated_at`. The future sync (which AD-8 says will be migration-free) will use per-row last-write-wins and will split one logical edit across two clocks.

**Closing rule: new AD-17, Entry aggregate lifecycle.**
- The core `entry` row is the sole tombstone and the sole version clock for an entry and its extension rows. Extension tables keyed 1:1 by `entry_id` have **no** `deleted_at` and are never deleted independently.
- Any command that changes an extension row also bumps `entry.updated_at` in the same transaction (via an H1 core operation).
- `entry.kind` is always derived from the module's rule (finance: the current `category.kind`). Every edit that changes a category re-derives it in the same transaction, through the core operation `setEntryKindTx`.
- Every income/expense/balance computation reads direction from `entry.kind` only. `fin_category.kind` is read only at write time.

---

## H3 — Finance tracker row identity and seeding are unowned (High)

**Unit A: Finance onboarding story.** On first launch it calls a core command to create a tracker `{primitive: 'amount', name: 'Finance', privacy: 'private'}`. Later it finds "its" tracker with `WHERE primitive = 'amount' LIMIT 1`.

**Unit B: Core CAP-8 epic.** Makes trackers user-defined as tracker-core.md says ("Trackers are user-defined"), and seeds a starter tracker for its own tests and demos. CAP-8 allows a second Amount tracker (for example a savings jar).

**Incompatibility.** Once two Amount rows exist, finance attaches entries to whichever comes first. The tracker IDs are random UUIDv7s, so there is no stable handle. Default categories have the same problem. Unit A seeds them in a drizzle migration (data in an "additive" migration with hard-coded IDs), and Unit C seeds them in a first-launch command with fresh UUIDs. The user gets duplicate "Food" categories, or seeds that skip silently on reinstall.

**Closing rule: new AD-18, Module registration and seeding.**
- `tracker` gains `module_key TEXT NOT NULL` (`'finance'`, `'user'` …). Single-instance modules are unique per `module_key` (partial unique index) and are looked up by key, never by primitive.
- Seeding (tracker row, default categories, default wallet if any) happens in exactly one idempotent `app/` command per module, `ensureSeeded()`, that upserts by stable `key` with a unique index. Migrations hold schema only, never data rows.

---

## H4 — Money edge values (High)

**H4a: opening balance sign and zero.**
- **Unit A: wallet form (CAP-4).** Applies AD-5 ("amounts … always greater than 0") to `opening_balance` and rejects 0 and negatives.
- **Unit B: onboarding.** Creates a default "Cash" wallet with `opening_balance = 0`. A user adding a credit-card or overdraft wallet needs a negative value.
- **Incompatibility:** Unit B's seed row fails Unit A's domain validator on the first edit, and credit wallets can't be modelled at all.

**H4b: input parsing.**
- **Unit A: entry keypad.** Turns the typed "50000" into minor units by multiplying by `10^exponent`.
- **Unit B: backfill grid quick-add.** Uses `Number(text)` as minor units.
- **Incompatibility:** with VND (exponent 0) both agree. With USD they differ by 100×. AD-12 routes formatting through `platform/format` but says nothing about parsing.

**H4c: currency-lock trigger.**
- **Unit A.** Locks currency "after the first entry" (literal AD-5) by checking `COUNT(entry) > 0`.
- **Unit B: onboarding.** Creates wallets with opening balances and maybe a transfer before any entry.
- **Incompatibility:** the user switches VND→USD with no entries yet, and every stored opening balance and transfer is silently reinterpreted.

**Closing rule: tighten AD-5.**
- "> 0" applies to `entry.value` (Amount primitive) and `fin_transfer.amount` only.
- `opening_balance` is a signed INTEGER and may be 0 or negative.
- `platform/format` owns both `formatMoney` and `parseMoney(text) → minor units`. No other code converts user input to minor units.
- Currency locks when the first money-bearing row of any table is written (wallet, transfer or entry). The check is in core, as `setting['core.currency_locked'] = true` written in that same transaction.
- Amounts must be ≤ `Number.MAX_SAFE_INTEGER`, and sums are computed in SQL.

---

## H5 — "Today", sticky date and `start_date` inclusivity (High)

**H5a: what "today" means.**
- **Unit A: date chips (CAP-2).** Computes "Today" as `new Date().toISOString().slice(0,10)`. That is a valid `YYYY-MM-DD` string, but it is the **UTC** date.
- **Unit B: home overview (CAP-7).** Computes the current month from local `getFullYear/getMonth`.
- **Incompatibility:** in Vietnam (UTC+7), an expense logged at 06:00 on the 1st is saved on the last day of the previous month. The home screen's "this month" doesn't show it. AD-7 governs bucketing but not how "today" is derived.

**H5b: sticky-date representation.**
- **Unit A.** Stores the sticky chip as the enum `'yesterday'` in zustand, a relative value.
- **Unit B: grid.** Stores absolute `YYYY-MM-DD`.
- **Incompatibility:** if the app stays open across midnight, Unit A's sticky "yesterday" silently moves a day during a batch session, which breaks CAP-2's success test.

**H5c: `start_date` boundary.**
- **Unit A: command validation (AD-6).** Rejects `occurred_on < start_date`, so entries on the start date are allowed.
- **Unit B: balance query.** Treats `opening_balance` as the balance at end of `start_date` and sums `occurred_on > start_date`.
- **Incompatibility:** an entry on the start date is accepted but missing from the balance. The case where the user edits `start_date` to a later date, after entries exist, is also undefined.

**Closing rule: tighten AD-7 and AD-6.**
- `core/domain/calendar` exports the only `today(clock)` and `toLocalDate(instant)`. Both use the device's local zone. ESLint bans `toISOString().slice` / `.split('T')` for dates.
- All persisted or ephemeral dates are absolute `YYYY-MM-DD`. Chips are labels computed from `today()`, never stored.
- `opening_balance` is the balance at the **start** of `start_date`. Entries and transfers with `occurred_on >= start_date` count.
- Changing `start_date` to a later date is rejected when rows would fall before it.

---

## H6 — Parallel migration generation and cross-module FKs (High)

**Unit A: Finance transfers epic.** Adds `fin_transfer` and runs `drizzle-kit generate`, which produces `drizzle/0003_*.sql` plus an updated `meta/_journal.json` and `0003_snapshot.json`.

**Unit B: Core epic (in parallel).** Adds an `entry` index and generates its own `0003_*`.

**Incompatibility.**
- Both are forward-only and additive and keep their tables in their own `schema.ts`, yet git merges produce two `0003` files and a journal or snapshot conflict. A "resolved" journal that keeps both entries but holds a stale snapshot makes the next generate emit duplicate DDL.
- drizzle-kit needs one `schema` config listing every module's file. If one unit uses a glob and another an explicit list, a new module's tables never get migrated.
- `fin_entry.entry_id REFERENCES entry(id)` cannot be declared in drizzle without importing core's table, which the matrix forbids (see H1). So one unit declares the FK and the other doesn't.

**Closing rule: tighten the Migrations convention.**
- `drizzle.config.ts` uses the glob `src/**/infra/schema.ts`.
- Migrations are generated only on an up-to-date `main` rebase. On conflict, delete your generated migration and regenerate; never hand-merge the journal or snapshots. CI fails if `drizzle-kit check` or a fresh `generate` produces a diff.
- Extension tables declare FKs to core tables, using the read-only import from AD-16.

---

## H7 — `entry.value` and `kind` semantics are finance-shaped (High, latent; surfaces with CAP-8's success test)

**Unit A: Core epic.** Applies AD-5 to the core table by adding `CHECK (value > 0)` on `entry.value` and `kind NOT NULL`, since AD-5 binds the core money columns.

**Unit B: proof-of-concept Duration or Yes/no tracker (CAP-8 success test).** Stores minutes in `value` for Duration. For Yes/no it stores `value = 0` for "no" and `kind = NULL`. A third author picks seconds for Duration.

**Incompatibility.** The Yes/no insert violates Unit A's CHECK. A shared Goal "Gaming ≤ 10h/week" sums `value` across Duration trackers that store different units. A spike service in core that filters `kind = 'expense'` hard-codes finance's vocabulary into core, which AD-2 forbids in spirit. `kind` vocabularies of two modules can collide (both use `'in'`).

**Closing rule: new AD-19, Primitive value contract.**
- `core/domain/primitives.ts` defines one canonical unit and range per primitive: Amount = minor units > 0; Duration = whole seconds ≥ 0; Count = integer ≥ 1; YesNo = 1 for done, and "no" is the absence of a row.
- Core enforces these in its `app/` operation per primitive, not as a table CHECK.
- Each module declares its `kind` set in a module manifest. Kinds are compared only together with `tracker_id`, so core services never hard-code a kind literal.
- Goals take a direction (`ceiling` | `floor`) and a kind filter from the manifest.

---

## H8 — Canonical finance figures are undefined (High)

**Unit A: home screen (CAP-7, AD-14).** Shows "money left" as the total balance (sum of wallets, AD-6) and sums only non-archived wallets, since the wallet list hides archived ones.

**Unit B: charts screen (CAP-7).** Shows "money left this month" as month income − month expense and includes archived wallets' entries.

**Unit C: wallet story.** Implements the opening balance as an income entry in an "Opening balance" category, so that it appears in history. This is legal: AD-4 forbids only transfers as entries.

**Incompatibility.**
- The home screen and charts disagree, and both pass CAP-7's literal test differently.
- Archiving a wallet with a non-zero balance changes the total.
- Unit C's approach inflates the start month's income and double-counts the opening balance against AD-6's formula.

**Closing rule: new AD-20, Canonical finance figures.**
- `trackers/finance/domain/figures.ts` is the only definition of `walletBalance`, `totalBalance`, `monthIncome`, `monthExpense`, `monthNet` and `moneyLeft`, with the choice stated (e.g. `moneyLeft = totalBalance`, `spent = monthExpense`).
- Archived wallets **are** included in `totalBalance`. Archiving a wallet with a non-zero balance is rejected unless its balance is 0.
- The opening balance is only `fin_wallet.opening_balance` and is never an entry. Future reconciliation "unknown" entries are normal entries with a seeded category.
- Every UI figure comes from these functions or their SQL twin, which is tested against them.

---

## H9 — `setting` namespace and survey persistence (Medium)

**Unit A: core i18n story.** Writes `setting('language', 'vi')`.

**Unit B: survey story.** Needs the one-vote flag (AD-11). The survey module has **no `infra/`** in the structural seed, so it cannot own a table. It calls a core setting command with key `'voted'`.

**Unit C: finance.** Stores `defaultWalletId` in `tracker.settings` JSON. Another finance story stores `last_category` in `setting`.

**Incompatibility.**
- Flat keys collide: a later survey round reuses `'voted'`, and a gym module stores its own `'language'` preference.
- There are two homes for per-tracker settings.
- Value encodings diverge (`'true'` vs `'1'` vs JSON).

**Closing rule: tighten AD-9's settings bullet.**
- `setting(key TEXT PK, value JSON)`. Keys are `<module>.<name>` (`core.language`, `core.currency`, `survey.voted.<surveyId>`). Each module declares a typed key registry. Only core writes the table, through `core/app` `setSetting(tx, key, value)`.
- Per-tracker configuration lives in `tracker.settings`. App-wide configuration lives in `setting`.

---

## H10 — i18n key and error-code collisions (Medium)

**Unit A: finance.** Adds `"save": "Lưu"` and error code `NOT_FOUND` mapped to `"errors.NOT_FOUND": "Không tìm thấy giao dịch"`, meaning "transaction not found".

**Unit B: survey.** Adds `"save"` with a different English casing and `NOT_FOUND` with "Survey not found".

**Incompatibility.** Both pass AD-12's key-set parity check. The JSON merge keeps one value, so one screen shows the other module's text. Error codes "map to an i18n key" but are not namespaced.

**Closing rule: tighten AD-12 and the Errors convention.**
- Top-level i18n namespaces: `common.*` (owned by `src/ui`), `core.*`, `finance.*`, `survey.*`. A module adds keys only under its own namespace or proposes them to `common`.
- Error `code` is `<module>.<CODE>` and maps to `<module>.errors.<CODE>`.
- CI also rejects duplicate keys within a file.

---

## H11 — Seeded category labels and archive semantics (Medium)

**Unit A: category settings (CAP-6).** Lets the user rename the default "Food" by writing `fin_category.label = 'Ăn uống'`.

**Unit B: entry picker.** Renders `t('finance.category.' + key)` whenever `key` is non-null, per AD-10's "seeded with stable keys and i18n labels".

**Incompatibility.** The rename has no effect in the picker but shows in settings.

Archive has a similar split:
- Unit A treats "rows still reference" as live rows only, and hard-deletes a category whose entries are all tombstoned.
- Unit B (future undo, or sync) resurrects such an entry and finds a dangling `category_id`.

**Closing rule: tighten AD-10 and AD-8.**
- The display label is `label ?? t(key)`. Renaming a seeded category sets `label` and keeps the `key`.
- "Referenced" counts tombstoned rows too. Wallets and categories are never hard-deleted once any row has referenced them.
- Archived wallets and categories are hidden from pickers but resolvable everywhere else.

---

## H12 — Sticky date vs grid preset (Medium)

**Unit A: CAP-2.** Owns `useEntryDraftStore.stickyDate`, set by the chips.

**Unit B: CAP-3 grid.** Opens the entry screen with a route param `?date=2026-11-24`. The entry screen prefers the param, and after save it leaves `stickyDate` untouched.

**Incompatibility.** After backfilling via the grid, the next entry from home reverts to the old sticky date. A Unit B′ instead writes the store directly from the grid and overwrites the user's deliberate sticky choice. Both are "ephemeral zustand state".

**Closing rule: tighten AD-9's ephemeral bullet.**
- One finance store, `trackers/finance/ui/entry-draft-store.ts`, exposes the only actions, `setEntryDate` and `resetDraft`.
- The grid preset calls `setEntryDate`, so the tapped date becomes sticky, which matches CAP-2's intent.
- The entry date has no route-param path.

---

## H13 — Finance privacy immutability is unenforceable (Medium)

**Unit A: core.** Builds `setTrackerPrivacy(id, value)` for CAP-8 user-defined trackers. It cannot import finance, so it cannot know which tracker is finance.

**Unit B: finance.** Assumes AD-15 holds because finance's own UI never offers the toggle.

**Incompatibility.** Any future generic "tracker settings" screen flips finance to `shareable`.

**Closing rule: fold into AD-18.** `tracker.privacy_locked INTEGER`, set at seed time from the module manifest. `setTrackerPrivacy` rejects locked trackers with `core.PRIVACY_LOCKED`.

---

## H14 — App ↔ survey-worker contract (Low)

**Unit A: app survey UI.** Sends `{surveyId: 'next-tracker-1', choice: 'gym'}`.

**Unit B: worker.** Validates `choice` against `['nested_log','duration',…]` (primitive keys) and stores counts keyed by `surveyId` as an integer.

**Incompatibility.** Every vote is rejected with a 400. App versions already in the field can't be changed, because AD-11 bans OTA updates.

**Closing rule: tighten AD-11.**
- One versioned contract file, `survey/domain/contract.ts` (types plus allowed choice IDs per `surveyId`). `survey-worker` imports it via a relative path at build time.
- The worker accepts unknown future `surveyId`s defined server-side, and never breaks old payloads.
- The response codes are fixed: 204 accepted, 409 duplicate ignored.

---

## Checked and found sound under this lens

- **AD-4 (transfers aren't entries).** No compliant unit can leak a transfer into income or expense, provided H8 fixes the opening-balance-as-entry route.
- **AD-11 network ban, enforced by ESLint.** This is clear and has a single owner.
- **AD-13 lock gate.** It has a single owner, the root layout. One thing to confirm when building: migrations run before the gate, which is harmless.
- **AD-1, AD-2.** Their rules are unambiguous. AD-2's matrix is the cause of H1, not a source of divergence by itself.

## Recommended edit order

H1 → H2 → H3 → H6 first. These are the rules every epic's first story depends on. Then H4/H5/H8, which decide the numbers the user sees. Then H7, which is needed before CAP-8's success test is attempted. H9–H14 can follow as small amendments.
