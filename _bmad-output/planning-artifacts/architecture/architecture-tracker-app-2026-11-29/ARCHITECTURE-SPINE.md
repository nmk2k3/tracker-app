---
name: 'Trabit v1'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'modular monolith, hexagonal-lite (ports & adapters): generic tracker core with per-primitive handlers + specialised tracker modules'
scope: 'Trabit v1 mobile app (Android + iOS) and the anonymous survey endpoint'
status: final
created: '2026-11-29'
updated: '2026-11-30'
binds: [CAP-1, CAP-2, CAP-3, CAP-4, CAP-5, CAP-6, CAP-7, CAP-8, CAP-9]
sources:
  - ../../../specs/spec-tracker-app/SPEC.md
  - ../../ux-designs/ux-tracker-app-2026-11-29/DESIGN.md
  - ../../ux-designs/ux-tracker-app-2026-11-29/EXPERIENCE.md
companions:
  - ../../../specs/spec-tracker-app/tracker-core.md
  - ../../../specs/spec-tracker-app/finance-rules.md
---

# Architecture Spine — Trabit v1

## Design Paradigm

Modular monolith with hexagonal layering. User-defined trackers are **data**: a `tracker` row handled by core's generic handler for its primitive. A **code module** is added only for a specialised tracker that needs its own entities. In v1 that is `finance`; `gym` comes later. `survey` is a non-tracker module.

Every module has these layers:

| Layer | Holds | May import |
| --- | --- | --- |
| `domain/` | pure TS types, rules, calculations | own `domain/`, core `domain/` |
| `app/` | commands (writes) and queries (reads) | own `domain/` + `infra/`, core `domain/` + `app/`, `platform/` |
| `infra/` | drizzle tables, repositories | own `domain/`, `platform/db`, core `infra/schema` (read-only, for joins and FKs) |
| `ui/` | screens, components, hooks | own `app/`, `src/ui`, `platform/{i18n,format}` |

```mermaid
flowchart TD
  routes["app/ (expo-router routes)"] --> finUI["trackers/finance/ui"]
  routes --> survUI["survey/ui"]
  finUI --> finApp["trackers/finance/app"]
  survUI --> survApp["survey/app"]
  finApp --> finDom["trackers/finance/domain"]
  finApp --> finInfra["trackers/finance/infra"]
  finApp --> coreApp["core/app"]
  survApp --> coreApp
  survApp --> net["platform/net (only network port)"]
  coreApp --> coreDom["core/domain"]
  coreApp --> coreInfra["core/infra"]
  finDom --> coreDom
  finInfra -->|"read-only schema"| coreInfra
  finInfra --> db["platform/db"]
  coreInfra --> db
```

Tracker modules never import each other. Core never imports a module. `domain/` never imports React, React Native, Expo or drizzle.

## Invariants & Rules

### AD-1 — Expo managed workflow with EAS Build [ASSUMPTION]

- **Binds:** all
- **Prevents:** native-project drift between platforms, and iOS builds that need a Mac the founder lacks.
- **Rule:** One Expo (managed) codebase for Android and iOS, built with EAS Build and shipped with EAS Submit. Native changes enter only as Expo config plugins or Expo modules. Do not commit `ios/` or `android/` folders.

### AD-2 — Layer and module dependency direction

- **Binds:** all
- **Prevents:** a tracker reaching into another tracker or into UI, which would make CAP-8 a rewrite.
- **Rule:** Follow the import matrix and diagram above. Enforce it with ESLint `import/no-restricted-paths` in CI.

### AD-3 — Generic core tables, module extension tables

- **Binds:** CAP-8, CAP-1, CAP-4, CAP-6
- **Prevents:** a finance-shaped core that other primitives can't reuse, and two modules owning one table.
- **Rule:** Core owns the `tracker`, `entry` and `setting` tables.
  - **`tracker`:** id, `primitive`, name, settings JSON, `privacy`, `privacy_locked`, and `module_key`. `module_key` is null for a data-only tracker and unique for a module's single-instance tracker.
  - **`entry`:** id, tracker_id, `occurred_on`, `value` INTEGER, `kind` (nullable module label), `subject_key` (nullable module grouping that goals and spikes can filter on; finance uses the category id), note, and timestamps.
  - **`value` meaning per primitive:**

    | Primitive | `value` holds |
    | --- | --- |
    | Amount | minor units |
    | Duration | minutes |
    | Countable event | count |
    | Yes/no | 1 |
    | Nested structured log | null, with detail in module tables |

  - **Module tables:** a module keeps its extra attributes in tables it owns. They are keyed 1:1 by `entry_id` or hold module-only entities. Finance owns `fin_wallet` (incl. nullable stable `key`, `name`, `type` ∈ `cash|bank|ewallet`, `opening_balance`, `start_date`, `archived_at`, `deleted_at`), `fin_category` (incl. `key`, `label`, `kind`, `archived_at`, `deleted_at`), `fin_entry` (entry_id, wallet_id, `category_id` NOT NULL) and `fin_transfer`.
  - Seeded rows (the `cash` wallet, default categories) resolve their display name from i18n (`finance.wallet.<key>`, `finance.category.<key>`) unless the user renamed them; wallet type labels come from `finance.walletType.<type>`.
  - **Table ownership:** every table has exactly one owning module, and only that module's `infra/` writes to it.

### AD-4 — Transfers are not entries

- **Binds:** CAP-5, CAP-7
- **Prevents:** transfers leaking into spending, income, goal or spike figures.
- **Rule:** A wallet-to-wallet transfer is one `fin_transfer` row (from_wallet, to_wallet, amount, occurred_on, timestamps, `deleted_at`). It never creates a core `entry`. Income, expense and every shared-service figure are computed from `entry` only.

### AD-5 — Money representation

- **Binds:** CAP-1, CAP-4, CAP-5, CAP-7
- **Prevents:** float drift, sign-convention clashes, and two input surfaces parsing the same keypresses differently.
- **Rule:**
  - All money is stored as INTEGER minor units.
  - `entry.value` (Amount) and `fin_transfer.amount` must be greater than 0. `opening_balance` is ≥ 0 in v1 (user decision; credit wallets deferred).
  - Direction comes only from `entry.kind` (`income` | `expense`). The sign is applied only in finance `domain/` calculations.
  - Every amount input (entry, transfer, wallet, setup) uses one numpad reducer in `platform/format` that holds a canonical buffer `{int, frac}`; `parseMoney(buffer, exponent)` turns it into minor units and never parses a localized display string.
  - Finance `domain/` owns the limits `MAX_AMOUNT_MINOR` (12 significant digits including the fraction) and `NOTE_MAX_CHARS` (100); commands check them.
  - The app currency (ISO 4217 code and exponent) is stored once in the `core.currency` setting. It is chosen at first launch, defaults to VND, and is locked once any wallet exists.

### AD-6 — Finance figures are derived, never stored

- **Binds:** CAP-3, CAP-4, CAP-5, CAP-7
- **Prevents:** a cached balance drifting from its entries, and screens disagreeing on the headline numbers.
- **Rule:** All finance `domain/` functions compute from live rows, never from a stored value.

  | Figure | Definition |
  | --- | --- |
  | Wallet balance | `opening_balance` + income − expense + transfers in − transfers out, counting only rows dated on or after `start_date` |
  | Money left | the sum of all wallet balances |
  | Spent this month | the sum of `expense` entries whose `occurred_on` is in the current month |
  | Logged day | a day with at least one entry or transfer |
  | Day total | the sum of `expense` entries with that `occurred_on`, over every entry of the day; income and transfers excluded |
  | Trackable range | from the earlier of the earliest `start_date` of a non-deleted wallet and the earliest live entry or transfer, to `calendar.today()`; only days inside it can be unlogged |

  - No balance column exists anywhere.
  - `start_date` is inclusive. `opening_balance` is the wallet's balance at the start of `start_date`, so rows dated earlier are already inside it: they are accepted, count in spending figures (Spent this month, Day total, Logged day) and never in the balance. Backfill is forgiving; no command rejects a past date for being before a wallet's start.
  - A wallet can be archived only when its balance is 0, and an archived wallet's balance stays 0: any command that would change it (create, edit, delete or restore of an entry or transfer touching it, or an opening-balance edit) is rejected with `finance.walletArchived`. The user unarchives first.
  - Money left and the Wallets total are the same domain function, summing all non-deleted wallets.
  - Moving a wallet's `start_date` only changes which rows its balance counts; it never rejects or rewrites them.

### AD-7 — Dates

- **Binds:** CAP-2, CAP-3, CAP-7
- **Prevents:** backfills landing on the wrong day or month, and the grid and overview bucketing differently.
- **Rule:**
  - `occurred_on` is a local calendar date `YYYY-MM-DD`, always stored as an absolute date.
  - `created_at`, `updated_at` and `deleted_at` are UTC ISO-8601 instants.
  - `core/domain/calendar.today()` is the only source of "today". Never derive it from `toISOString()`.
  - All day, week and month bucketing goes through `core/domain/calendar`. Weeks start on Monday. [ASSUMPTION]
  - The sticky date (CAP-2) lives in one store, `finance/ui/sticky-date`, read by the entry sheet, the transfer sheet and the Home day switcher. Its writers are: a date-chip or inline-picker selection in create mode, a day-switcher step, swipe or pick on Home, a day-cell tap, Day detail "+", "Về hôm nay", and the reset. It is written on selection, not on save. Edit mode copies the row's date into its own draft and never reads or writes the store.
  - It resets to today on cold start and whenever `calendar.onDayChange` fires. `core/domain/calendar` exposes `onDayChange` (foreground return on a new day, plus a midnight timer while open); every "current month" query subscribes to it.
  - Commands reject `occurred_on` later than `calendar.today()`.
  - The entry screen shows the selected date whenever it is not today.

### AD-8 — Identity and timestamps

- **Binds:** all tables
- **Prevents:** ID collisions and a migration rewrite when sync arrives.
- **Rule:** Primary keys are client-generated UUIDv7 text from `uuid` v7. `react-native-get-random-values` is imported first in the app entry. Every row carries `created_at` and `updated_at`.

### AD-9 — State mutation path

- **Binds:** all
- **Prevents:** screens writing the database ad hoc, and partial writes.
- **Rule:**
  - Every persistent write is an `app/` command.
  - UI reads only through module query hooks built on drizzle `useLiveQuery`.
  - Ephemeral UI state (sticky date, entry drafts) lives in zustand and is never persisted. Anything remembered across restarts is a setting.
  - Persistent settings go through the core settings port under namespaced keys (`<module>.<key>`). Finance keeps the last-used wallet, preselected for CAP-1, in `finance.lastWalletId`.
  - `finance.lastWalletId` is written only by `logEntry`, inside its transaction. The default wallet for the entry sheet and the transfer "From" field comes only from finance `domain/resolveDefaultWallet`: the last-used wallet if it is active, otherwise the oldest active wallet.
  - Every setting key is declared with its owner in `core/domain/settings-keys.ts`: `core.language`, `core.theme`, `core.currency`, `core.setupDoneAt`, `core.installedOn`, `finance.lastWalletId`, `finance.calendarView`, `survey.voted.<id>`, `survey.choice.<id>`, `survey.cardDismissed.<id>`. Settings are the only persistence outside module tables; no AsyncStorage or MMKV.

### AD-10 — Categories

- **Binds:** CAP-1, CAP-6, CAP-7
- **Prevents:** an edit flipping historical income into expense, and two label sources disagreeing.
- **Rule:**
  - `fin_category.kind` is fixed at creation.
  - A default category has a stable `key`. Its label comes from i18n `finance.category.<key>` unless the user renames it, in which case `label` wins.
  - `fin_entry.category_id` is NOT NULL. Each side has a seeded fallback: key `other` (kind `expense`) and key `other_income` (kind `income`), both labelled "Khác". `logEntry` (the command, not the UI) resolves a missing category to the fallback of the requested side, expense by default. `domain/` rejects archiving, deleting or renaming the kind of either fallback.
  - Edit commands treat a missing `categoryId` as unchanged. The edit sheet always shows the entry's current category as selected, even when archived; the chip grid lists active categories plus that one.
  - Inline "+ Mới" commits `createCategory` immediately; `logEntry` takes only a `categoryId`.
  - Category names are unique per kind, case-insensitively, against the resolved labels of every active category in both locales (a domain check).
  - Deleting a wallet or category is allowed only when no row, live or deleted, references it (AD-17); otherwise it can only be archived.

### AD-11 — Network boundary and survey contract

- **Binds:** CAP-9, the data-egress constraint
- **Prevents:** data leaving the device beyond the anonymous vote, and the app and the worker disagreeing on the wire format.
- **Rule — app side:**
  - Only `src/survey` performs network I/O, through `platform/net`. ESLint bans `fetch` and `XMLHttpRequest` everywhere else.
  - Survey options ship inside the app. Nothing is downloaded.
  - The app sends `POST /v1/vote` with body `{surveyId, choice, comment?}` and nothing else. `choice` is an option id from the bundled list (`other` for "Khác"); the worker validates it against its own copy of the list.
  - `comment` is optional free text (≤ 200 characters) typed under "Khác". It is sent only when the user ticks an explicit, unticked-by-default consent box on that submission that says the text leaves the device. Without consent, the text is discarded on submit and never stored.
  - It sends only when the user submits. `204` means the vote was accepted, and `4xx` means it was rejected.
  - When offline, the app shows an error and the user retries manually. There is no background retry queue.
  - The app sets `survey.voted.<surveyId>` and `survey.choice.<surveyId>` only after a `204`. The Home card's dismissal is `survey.cardDismissed.<surveyId>`; its N-day trigger counts from `core.installedOn`. Survey never reads tracker data.
- **Rule — worker side:**
  - It stores per-option counts and, separately, consented comments as `{surveyId, text}` with no timestamp finer than the day, no IPs, headers or request logs. Workers Logs/observability is disabled.
  - `GET /v1/results` requires a bearer secret held in the worker environment.
  - The `development` and `preview` builds point at a separate preview worker and D1 database.
- **Rule — dependencies:**
  - Do not install `expo-updates` or any analytics, telemetry or crash SDK.
  - CI checks runtime dependencies against `deps-allowlist.json`. Adding to it is a spine change.

### AD-12 — Localisation and formatting

- **Binds:** all UI
- **Prevents:** hard-coded strings, a missing translation, key collisions, and inconsistent money or date display.
- **Rule:**
  - Every user-visible string is an i18next key namespaced by module (`core.*`, `finance.*`, `survey.*`).
  - `locales/vi.json` and `locales/en.json` have identical key sets, checked in CI.
  - Error codes reuse the same namespace (`finance.dateInFuture`).
  - Money and dates are formatted only through `platform/format`: `formatMoney(minor, {variant: 'full'|'compact'|'spoken', sign: 'none'|'income'|'expense'|'transfer'})` and `formatDate(date, variant)`, using `Intl`, the app currency and the active locale. Compact suffixes (`35k`, `1,2tr`) come from an explicit per-locale table, not `Intl` compact notation. The minus sign is U+2212. Chart labels and accessibility labels call these functions; unit tests pin the compact outputs per locale.
  - The initial language is Vietnamese if the device locale starts with `vi`, and English otherwise. The user can switch it in settings.

### AD-13 — No app lock in v1

- **Binds:** the no-app-lock decision (SPEC non-goal)
- **Prevents:** a partial lock gate or privacy cover built ad hoc by a story.
- **Rule:**
  - v1 ships no app lock, no privacy cover and no secure-window flag. Do not install `expo-local-authentication` or `expo-screen-capture`; neither is on the dependency allowlist.
  - Finance data relies on the OS sandbox, device encryption and the phone's own screen lock (AD-20 keeps it off OS backups).

### AD-14 — Cold-start budget (< 1 s)

- **Binds:** the < 1s open constraint, CAP-7
- **Prevents:** startup creep from network, heavy libraries or many queries.
- **Rule:**
  - The cold path makes no network calls.
  - Chart code is lazy-loaded off the home route.
  - The home screen's data comes from one `useHomeData()` hook built with the drizzle query builder (no raw `sql` in live queries), so live-query tracking covers `entry`, `fin_entry`, `fin_transfer` and `fin_wallet`.
  - The UI font (Inter, weights 400/500/600 only, listed file by file; Android uses the plugin's object form so the family name matches iOS) is embedded at build time through the `expo-font` config plugin, never fetched or loaded at runtime. Font names appear only in `src/ui` typography tokens.
  - Icons are imported per file (`phosphor-react-native/src/icons/<Name>`); ESLint `no-restricted-imports` bans the package root.
  - The time until the home screen is interactive is measured on a low-end Android release build before each store release.

### AD-15 — Tracker privacy

- **Binds:** CAP-8, the finance-private constraint
- **Prevents:** a future share, rank or summary feature exposing finance.
- **Rule:**
  - The finance tracker is created with `privacy = 'private'` and `privacy_locked = true`.
  - `core/app` rejects any change to the privacy of a locked tracker.
  - Any share or rank feature filters on `privacy = 'shareable'`.

### AD-16 — Transactions and cross-module reads

- **Binds:** all writes; CAP-1, CAP-4, CAP-5, CAP-7
- **Prevents:** an `entry` committed without its `fin_entry`, nested-transaction errors, and a balance or overview query with no legal home.
- **Rule:**
  - `platform/db` exposes `runInTransaction(fn(tx))`.
  - Only `app/` commands open a transaction, one per command.
  - Repositories and core operations take `tx` and never open their own.
  - A tracker's `infra/` may import core's schema read-only for joins and foreign keys. It never writes core tables directly; it calls core operations with `tx`.
  - The database is opened with `openDatabaseSync(name, { enableChangeListener: true })`.

### AD-17 — Tombstones and restore

- **Binds:** CAP-1, CAP-4, CAP-5, CAP-6, CAP-7, AD-8
- **Prevents:** two delete models, Undo changing a row's identity, and a restore pointing at a vanished wallet or category.
- **Rule:**
  - The tombstoned aggregates are the core `entry` (owning its `fin_entry` extension), `fin_transfer`, `fin_wallet` and `fin_category`. Each carries `deleted_at`; extension rows never do. Nothing is hard-deleted in v1.
  - Delete is immediate: `deleteEntry` and `deleteTransfer` set `deleted_at` and bump `updated_at` in one transaction. No delayed commit and no hide-then-commit in UI state.
  - Undo calls `restoreEntry(id)` or `restoreTransfer(id)`: same id, `deleted_at` cleared, `updated_at` bumped, re-validated like an edit (AD-6, AD-7). A restore never re-inserts.
  - Every edit re-derives `kind` and `subject_key` from the current category and bumps `entry.updated_at`, in the same transaction. Edits to a transfer re-validate that the wallets differ.
  - Repository helpers exclude deleted rows of all four tables from every query.

### AD-18 — Module identity and seeding

- **Binds:** CAP-6, CAP-8
- **Prevents:** finding the finance tracker by guessing, and default data seeded twice.
- **Rule:**
  - A module finds its tracker by `module_key` (finance uses `finance`).
  - Each module exposes an idempotent `ensureSeeded(tx)`, run at startup after migrations. It upserts by stable key: the tracker row and the default categories (including both fallbacks, `other` and `other_income`). It never creates wallets.
  - First launch shows if and only if `core.setupDoneAt` is absent, and nothing persists before it completes. One command, `completeSetup({language, currency, cashOpeningBalance, cashStartDate})`, writes `core.language`, `core.currency`, the `cash` wallet, `core.installedOn` and `core.setupDoneAt` in one transaction.
  - Migrations carry no data.

### AD-19 — Schema migrations on user devices

- **Binds:** all tables
- **Prevents:** a failed upgrade destroying the only copy of the user's data, and parallel branches colliding in the migration journal.
- **Rule — at startup:**
  - Migrations run through drizzle `useMigrations` before any route renders.
  - Before a pending migration runs, the DB file is copied to `trabit.db.bak`, keeping one copy.
  - If a migration fails, a blocking error screen offers retry. The app never runs on a half-migrated schema.
- **Rule — schema changes:**
  - v1 migrations are additive only: new tables, or columns that are nullable or have a default. No drop or rename.
  - Schemas live in `src/**/infra/schema.ts`.
- **Rule — in CI:**
  - Migrations are generated only on a branch rebased onto `main`. On conflict, regenerate; never hand-merge.
  - CI runs `drizzle-kit check` and an upgrade test from every released schema.

### AD-20 — OS backup disabled [ADOPTED]

- **Binds:** the data-egress constraint
- **Prevents:** Android Auto Backup and iCloud copying the finance database off the device.
- **Rule:**
  - The app config sets `android.allowBackup: false`.
  - On iOS, the SQLite directory is marked excluded from backup (`NSURLIsExcludedFromBackupKey`) at startup.
  - Both are verified on a preview build before each release.

### AD-21 — Shell surfaces and the feed contract

- **Binds:** CAP-1, CAP-3, CAP-7, CAP-9
- **Prevents:** two owners of a widget on Home, four row shapes for one list component, and day totals computed over a partial page.
- **Rule:**
  - Shell surfaces (Home, Settings) are composed in `app/` routes. A route may import several modules' `ui/` and place their widgets in slots; modules still never import each other.
  - `finance/app` exports one `FeedRow` union (`{type:'entry', …} | {type:'transfer', …}`) and one `groupByDay(rows)`. Home, Day detail, Category entries and Wallet detail all use them.
  - The Home feed window is bounded by days (the last 7 logged days), never by a row count. Day totals follow AD-6.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | Tables are snake_case and singular, with a module prefix on extension tables (`fin_`). TS types are PascalCase. Commands are verb-first (`logEntry`, `transferBetweenWallets`). Files are kebab-case. |
| Ids & dates | UUIDv7 text. `occurred_on` is `YYYY-MM-DD`. Instants are UTC ISO-8601. The random-values polyfill is the first import. |
| Money | INTEGER minor units, parsed with `parseMoney`, formatted with `platform/format` |
| Errors | Commands return `{ ok: true, value } \| { ok: false, code }`, where `code` is a namespaced i18n key. Expected failures never throw. |
| Settings | Go through the core settings port with `<module>.<key>` keys |
| Tests | `*.test.ts` colocated and run with jest-expo. Every money, date and derived-figure function in `domain/` has unit tests. |
| Logging | No remote logging. `console` only in development, stripped from production. |

## Stack

Verified against the npm registry on 2026-11-30 for Expo SDK 58. Install native modules with `npx expo install`.

| Name | Version |
| --- | --- |
| Expo SDK | 58.1.0 |
| React Native | 0.88.1 |
| React | 19.3.0 |
| TypeScript | ~6.0.3 |
| expo-router | 58.0.33 |
| expo-sqlite | 58.0.18 |
| drizzle-orm | 0.45.4 |
| drizzle-kit | 0.31.11 |
| i18next | 27.2.10 |
| react-i18next | 18.0.3 |
| expo-localization | 58.0.5 |
| zustand | 5.1.0 |
| uuid | 14.0.3 |
| react-native-get-random-values | 2.1.0 |
| react-native-gifted-charts | 1.4.83 |
| react-native-svg | 15.16.0 |
| expo-font | 58.0.12 |
| @expo-google-fonts/inter | 0.4.2 |
| phosphor-react-native | 3.0.6 |
| expo-haptics | 58.0.8 |
| jest-expo | 58.0.16 |
| Cloudflare Workers + D1 (wrangler, Node ≥ 22.12) [ASSUMPTION] | 4.169.1 |

## Structural Seed

```text
trabit/
  app/                      # expo-router routes; thin; shell surfaces (Home, Settings) compose module ui/ (AD-21)
  src/
    core/{domain,app,infra}/        # tracker, entry, setting, calendar, primitive handlers, settings port
    trackers/finance/{domain,app,infra,ui}/
    survey/{domain,app,ui}/         # only network-using module; persists via core settings port
    platform/{db,net,i18n,format}/
    ui/                     # shared presentational components
  locales/{vi,en}.json
  survey-worker/            # Cloudflare Worker + D1: POST /v1/vote, GET /v1/results
  drizzle/                  # generated migrations (from src/**/infra/schema.ts)
  deps-allowlist.json
```

```mermaid
erDiagram
  tracker ||--o{ entry : has
  entry ||--o| fin_entry : "extended by"
  fin_wallet ||--o{ fin_entry : holds
  fin_category ||--o{ fin_entry : classifies
  fin_wallet ||--o{ fin_transfer : "from / to"
  setting {
    text key
    text value
  }
```

```mermaid
flowchart LR
  dev["Dev (WSL/Linux)"] -->|eas build| eas["EAS Build: development / preview / production"]
  eas -->|eas submit| stores["Play internal/closed/production; TestFlight/App Store"]
  stores --> phone["Device: SQLite, local only, OS backup off"]
  phone -->|"user-submitted anonymous vote only"| worker["survey-worker (prod)"]
  worker --> d1[("D1: vote counts")]
  eas -.->|"development / preview builds"| workerPrev["survey-worker (preview) + D1"]
  dev -->|wrangler deploy| worker
```

## Release & Operations

| Concern | Decision |
| --- | --- |
| Versioning | Semver `version` in app config. EAS auto-increments the build numbers. |
| Signing | Credentials managed by EAS |
| Store tracks | Play: internal → closed → production. iOS: TestFlight → App Store. |
| Hotfix | A new store build. There is no OTA path (AD-11). |
| Privacy policy | A static page [ASSUMPTION: Cloudflare Pages], linked from both store listings and from in-app settings |
| Support | The email address in the store listing [ASSUMPTION] |
| Store privacy labels | Declare the survey vote conservatively on both stores: Apple "Other Data" and Play Data safety, not linked to identity, not shared, not used for tracking, purpose Analytics. Also declare the optional consented survey comment as user content (Apple "Other User Content", Play "Other in-app messages/user content"), same flags. Nothing else is collected. |
| Pre-release checks | Cold-start time (AD-14), backup exclusion (AD-20), the migration upgrade test (AD-19), and the vi/en key parity check (AD-12) |

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| CAP-1 fast entry | trackers/finance/{app,ui} | AD-3, AD-5, AD-9, AD-10, AD-16, AD-17, AD-21 |
| CAP-2 date chips + sticky date | trackers/finance/ui/sticky-date (zustand) | AD-7, AD-9 |
| CAP-3 backfill grid | trackers/finance/ui + core/domain/calendar | AD-6, AD-7, AD-21 |
| CAP-4 wallets + opening balance | trackers/finance/{domain,infra}; first launch via completeSetup | AD-5, AD-6, AD-16, AD-17, AD-18 |
| CAP-5 transfers | trackers/finance (fin_transfer) | AD-4, AD-6 |
| CAP-6 categories | trackers/finance (fin_category) | AD-10, AD-17, AD-18 |
| CAP-7 monthly overview + charts | trackers/finance/{app,ui} | AD-4, AD-6, AD-7, AD-14 |
| CAP-8 generic tracker core | core/* | AD-2, AD-3, AD-15, AD-18 |
| CAP-9 survey | survey/*, survey-worker/, Home slot in app/ | AD-11, AD-21 |
| vi/en UI | platform/i18n, platform/format | AD-12 |
| Data stays on device | platform/net, app config | AD-11, AD-20 |

## Deferred

| Item | Why it can wait |
| --- | --- |
| Goal and spike-detection schema | SHOULD scope. `entry.kind` and `entry.subject_key` (AD-3) already give shared services what they need to filter on. |
| Allowing OS backup (user's own Google/iCloud) | The user chose to keep it off for v1. Revisit together with backup and export. |
| Storage for the Nested structured log primitive (gym) | No such tracker in v1. AD-3 lets that module own its tables. |
| Notes and plan-vs-done storage | LATER scope. The tracker-core rule "plans never count" binds whoever builds it. |
| `is_estimated` column | COULD scope. Adding it later is an additive migration (AD-19). |
| Sync protocol and conflict resolution | Not in v1. AD-8 and AD-17 (UUIDv7, `updated_at`, tombstones) keep it migration-free. |
| Backup and CSV export/import | COULD scope. The data loss is an accepted risk. |
| UI for creating user-defined trackers | No v1 UI. Core primitive handlers (AD-3) already support it. |
| Visual design tokens and chart styling | Owned by `DESIGN.md` (in `sources`). Screen behavior that mutates state or defines a shared figure is governed by the ADs above; pure presentation follows `EXPERIENCE.md`. |
| Survey anti-abuse beyond one vote per install | Low stakes. Revisit if vote counts look manipulated or comments are spammed. |
| In-app lock (biometric gate, privacy cover) | Cut from v1 by the founder (AD-13). Adding it later is a root-layout gate plus two Expo modules; no data change. |
| Credit or overdraft wallets (negative opening balance) | `opening_balance ≥ 0` in v1 (AD-5). Relaxing it later needs only a UI sign key and a rule change. |
| Upgrading to TypeScript 7 | Stay on the Expo template pin until Expo adopts it. |
