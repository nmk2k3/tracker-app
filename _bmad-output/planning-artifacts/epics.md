---
status: final
stepsCompleted: [1, 2, 3, 4]
inputDocuments:
  - _bmad-output/specs/spec-tracker-app/SPEC.md
  - _bmad-output/specs/spec-tracker-app/tracker-core.md
  - _bmad-output/specs/spec-tracker-app/finance-rules.md
  - _bmad-output/specs/spec-tracker-app/deferred-scope.md
  - _bmad-output/specs/spec-tracker-app/rejected-alternatives.md
  - _bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/DESIGN.md
  - _bmad-output/planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/EXPERIENCE.md
---

# tracker-app (Trabit v1) - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for tracker-app (Trabit v1), decomposing the requirements from the SPEC (used in place of a PRD), the UX design contract (DESIGN.md + EXPERIENCE.md), and the architecture spine into implementable stories.

## Requirements Inventory

### Functional Requirements

FR1: User logs an income or expense entry where only the amount is required; income vs expense is inferred from the entry's category. (CAP-1)
FR2: From Home, with an existing category and the correct date already set, an entry is saved in ≤ 3 taps: add, category, save; amount keystrokes are not counted. (CAP-1)
FR3: User picks the entry date via quick chips (Today / Yesterday / Day before / calendar); the chosen date stays selected (sticky) across consecutive entries, so logging 5 entries for one past date needs one date selection. (CAP-2)
FR4: User sees a week or month grid that marks days with no entries or transfers; tapping an empty day opens entry with that date preset; a week of backfill takes < 5 minutes. (CAP-3)
FR5: User keeps multiple wallets (cash, bank accounts, e-wallets), each with its own start date and opening balance (≥ 0 in v1); wallet balance = opening balance + its income − its expenses + transfers in − transfers out; the total equals the sum of wallet balances. (CAP-4, finance-rules)
FR6: A wallet can be archived only at a 0 balance, and its balance stays 0 while archived. (finance-rules)
FR7: User moves money between wallets; a transfer changes both balances, leaves the total unchanged, and never appears in income or spending figures. (CAP-5)
FR8: User categorises entries from ~6 default categories (Ăn uống, Đi lại, Mua sắm, Hóa đơn, Giải trí as expense; Lương / Thu nhập as income; plus fallback Khác) and can add their own; each category's income/expense type is fixed at creation; an entry saved without a category files under "Khác"; user-created categories count on the correct side of the overview. (CAP-6, finance-rules)
FR9: Home shows Money left (sum of wallet balances) and Money spent this month (expense entries this month, transfers excluded). (CAP-7)
FR10: With one tap from Home, user opens a monthly overview with simple charts, a spending-by-category ranking, and income vs spending; figures match the month's entries excluding transfers. (CAP-7)
FR11: Finance is one tracker on a generic tracker core (five data primitives, user-defined trackers as data, shared Goal mechanism modelled); a tracker of another primitive can be defined without migrating finance data or changing finance code. (CAP-8)
FR12: User votes in-app for which tracker comes next; the vote is sent only on explicit submit; an optional comment under "Khác" is sent only when the user ticks an unticked-by-default consent box on that submission; no identifiers or financial data are sent; the founder can read counts per tracker and consented comments. (CAP-9)
FR13: (Removed 2026-11-30) App lock is cut from v1; see SPEC non-goals and architecture AD-13.
FR14: User picks one app-wide currency at first launch (default VND); it applies to all wallets. (SPEC constraint + assumption)
FR15: The UI is available in Vietnamese and English at launch. (SPEC constraint)

### NonFunctional Requirements

NFR1: Offline-first — every v1 feature works with no network; data is stored on the device; no signup or account.
NFR2: The app opens (Home interactive) in < 1 second, measured on a low-end Android release build.
NFR3: No ads; free core features never move behind a paywall; no paid tiers in v1.
NFR4: Ships on Android and iOS from one cross-platform codebase built by a solo developer.
NFR5: Input is by tapping; typed shorthand is not a supported input method.
NFR6: No bank sync and no reading of bank notifications or SMS.
NFR7: No financial, usage, analytics or crash data leaves the device; no third-party analytics, telemetry or crash SDKs; the only network use is the user-submitted survey vote (+ consented comment).
NFR8: Finance data is private by default and is never shared or ranked.
NFR9: No app-level database encryption; rely on the OS sandbox and device encryption.
NFR10: Daily loggers are first-class; the design must not over-fit to batch logging.
NFR11: Notebook-style feel comes from layout with readable type; no handwriting fonts.
NFR12: Store publication requires a privacy policy covering financial data and the consented survey comment; store privacy labels declare the vote (analytics) and comment (user content) as not linked to the user.
NFR13: v1 has no backup and OS backup (Android Auto Backup, iCloud) is disabled; losing the phone loses the data (accepted risk).
NFR14: Speed targets: a typical entry ≤ 3 taps; a week of backfill < 5 minutes.

### Additional Requirements

- **Starter (Epic 1 Story 1):** Expo SDK 58 managed workflow + EAS Build/Submit (AD-1); expo 58.1.0, react-native 0.88.1, react 19.3.0, expo-router 58.0.33, TypeScript ~6.0.3; no committed `ios/`/`android/`; native changes only via config plugins. Install native modules with `npx expo install`.
- **Structure & boundaries (AD-2, seed):** `app/` routes; `src/core/{domain,app,infra}`, `src/trackers/finance/{domain,app,infra,ui}`, `src/survey/{domain,app,ui}`, `src/platform/{db,net,i18n,format}`, `src/ui`; import matrix enforced by ESLint `import/no-restricted-paths` in CI; `domain/` never imports React/RN/Expo/drizzle.
- **Data layer (AD-3, AD-16, AD-19):** expo-sqlite 58.0.18 opened with `openDatabaseSync(name, {enableChangeListener: true})`; drizzle-orm 0.45.4 / drizzle-kit 0.31.11; core tables `tracker`, `entry`, `setting`; finance tables `fin_wallet` (key, name, type cash|bank|ewallet, opening_balance, start_date, archived_at, deleted_at), `fin_category` (key, label, kind, archived_at, deleted_at), `fin_entry` (entry_id, wallet_id, category_id NOT NULL), `fin_transfer`; `runInTransaction`, only `app/` commands open a transaction; migrations via `useMigrations` before any route renders, DB copied to `trabit.db.bak` before a pending migration, blocking error screen on failure, additive-only; CI `drizzle-kit check` + upgrade test from every released schema.
- **Identity & lifecycle (AD-8, AD-17):** UUIDv7 PKs (`uuid` 14.0.3, `react-native-get-random-values` 2.1.0 imported first); `created_at`/`updated_at` on every row; tombstones (`deleted_at`) on entry, fin_transfer, fin_wallet, fin_category; immediate delete + `restoreEntry`/`restoreTransfer` (same id, re-validated); delete wallet/category only when never referenced, else archive.
- **Money (AD-5):** INTEGER minor units; entry value and transfer amount > 0; opening balance ≥ 0; direction only from `entry.kind`; one numpad reducer with canonical buffer `{int, frac}` and `parseMoney(buffer, exponent)`; `MAX_AMOUNT_MINOR` (12 significant digits) and `NOTE_MAX_CHARS` (100) checked by commands; currency locked once any wallet exists.
- **Derived figures (AD-6):** no stored balances; wallet balance, Money left, Spent this month, Logged day, Day total (expense only, whole day), Trackable range (earliest wallet start_date → today); archived wallet balance immutable (`finance.walletArchived`); `updateWallet` cannot move start_date past earliest entry/transfer; commands reject entries/transfers before wallet start_date.
- **Dates (AD-7):** `occurred_on` local `YYYY-MM-DD`; instants UTC ISO; `calendar.today()` sole source of today; bucketing via `core/domain/calendar`, weeks start Monday; `calendar.onDayChange`; one sticky-date store `finance/ui/sticky-date` with listed writers, reset on cold start and day change, edit mode never touches it; commands reject future dates.
- **Mutation & settings (AD-9):** all writes are `app/` commands returning `{ok, value} | {ok:false, code}`; UI reads via drizzle `useLiveQuery` hooks; zustand for ephemeral state (zustand 5.1.0); settings key registry in `core/domain/settings-keys.ts`; `resolveDefaultWallet`; `finance.lastWalletId` written only by `logEntry`; no AsyncStorage/MMKV.
- **Categories (AD-10):** stable keys + i18n labels for defaults; `other` fallback, immune to archive/delete; edit keeps current category; inline "+ Mới" commits `createCategory` immediately; uniqueness per kind, case-insensitive, across both locales.
- **Network & survey (AD-11):** only `src/survey` via `platform/net` does network I/O (ESLint bans fetch/XHR elsewhere); `POST /v1/vote {surveyId, choice, comment?}` → 204; options bundled; manual retry offline; settings `survey.voted/choice/cardDismissed.<id>`; trigger counts from `core.installedOn`; worker on Cloudflare Workers + D1 (wrangler 4.169.1) stores counts and consented comments only, no IPs/logs; `GET /v1/results` with bearer secret; separate preview worker + D1; no `expo-updates`; CI checks runtime deps against `deps-allowlist.json`.
- **i18n & formatting (AD-12):** i18next 27.2.10 / react-i18next 18.0.3 / expo-localization 58.0.5; namespaced keys; vi/en key parity checked in CI; `formatMoney(minor, {variant: full|compact|spoken, sign})` and `formatDate` in `platform/format`; explicit compact table (`35k`, `1,2tr`); minus U+2212; initial language vi if device locale is vi, else en.
- **No app lock (AD-13):** do not install expo-local-authentication or expo-screen-capture; no lock gate or privacy cover.
- **Cold start (AD-14):** no network on cold path; charts (react-native-gifted-charts 1.4.83 + react-native-svg 15.16.0) lazy-loaded; `useHomeData()` single query-builder hook; Inter 400/500/600 embedded via expo-font (58.0.12) config plugin from `@expo-google-fonts/inter` 0.4.2; phosphor-react-native 3.0.6 per-file icon imports enforced by ESLint; cold-start measured before each release.
- **Privacy (AD-15, AD-20):** finance tracker `privacy='private'`, `privacy_locked=true`; `android.allowBackup: false`; iOS SQLite dir excluded from backup; verified on preview build before release.
- **Seeding & setup (AD-18):** module found by `module_key`; idempotent `ensureSeeded(tx)` for tracker + default categories (incl. `other`), never wallets; `completeSetup` writes language, currency, `cash` wallet, `core.installedOn`, `core.setupDoneAt` in one transaction.
- **Shell surfaces (AD-21):** Home and Settings composed in `app/` routes from module widgets; one `FeedRow` union + `groupByDay`; Home feed bounded to the last 7 logged days.
- **Release & ops:** EAS profiles development/preview/production; Play internal → closed → production, TestFlight → App Store; semver, EAS-managed signing; hotfix = new store build; privacy policy static page (Cloudflare Pages); support via store-listing email; pre-release checks: cold start, backup exclusion, migration upgrade test, i18n parity.
- **Testing:** jest-expo 58.0.16; unit tests pin compact money formats per locale. The TEA system test design (`_bmad-output/test-artifacts/test-design-architecture.md`, `test-design-qa.md`) adds the following. Commands are integration-tested on a Node SQLite driver (TC-2). The clock is injectable (TC-1). Maestro E2E flows run on development and preview builds with stable `testID`s (TC-3). Worker API tests run against `wrangler dev`. Coverage gates are ≥ 90 % on domain code and ≥ 80 % overall. Story ACs tagged `TEA <id>` trace to that plan.

### UX Design Requirements

UX-DR1: Implement DESIGN.md color tokens as a theme with light and dark sets (every `colors.X` ↔ `colors.X-dark`), following the system setting with a Settings override (System / Light / Dark) persisted as `core.theme`.
UX-DR2: Implement typography tokens (amount-display, title, body, amount, label, meta, numpad) in Inter with tabular figures on amount roles; honor OS font scaling; no all-caps labels.
UX-DR3: Implement spacing (4px scale, margin-mobile 16, dot-grid-pitch 16, tap-min 48) and radius tokens (sm 6, md 12, lg 20, full) as the only layout constants; Calendar grid uses 8px side margins.
UX-DR4: Render the dot-grid paper background on primary canvases (Home, Calendar, Overview, Wallets), never behind numbers inside cards or sheets; flat tonal elevation with soft shadow only on entry sheet and add button (none in dark).
UX-DR5: headline-figure component: label + amount-display figure; "Còn lại" taps to Wallets, "Đã chi tháng này" taps to Overview; shrinks to fit one line, digits never truncated.
UX-DR6: entry-row component (56px): category icon, label (note if present, else category), wallet name meta, signed amount (+ income / − expense / → transfer with neutral color); tap opens edit (transfer → transfer-sheet); swipe left deletes with Undo toast.
UX-DR7: day-group-header: date + day total (expense only), non-interactive; used by Home, Day detail, Category entries, Wallet detail via shared FeedRow/groupByDay.
UX-DR8: add-button (56px accent circle, bottom-right above tab bar) on Home and Calendar only; opens entry sheet with sticky date, default wallet, numpad focused.
UX-DR9: entry-sheet: bottom sheet with amount, date-chip row, wallet-selector, category-chip grid, optional note-field (≤ 100 chars), numpad, Save (disabled until amount > 0); swipe-down with unsaved input asks "Bỏ khoản này?"; edit mode adds Delete; Save closes sheet, shows "Đã lưu" toast and light haptic.
UX-DR10: transfer-sheet: same shell; From → To wallet rows, amount in transfer color, date chips (shared sticky store), optional note, helper "Chuyển tiền không tính là chi tiêu."; Save disabled until amount > 0 and wallets differ ("Chọn ví khác").
UX-DR11: date-chip row (Hôm nay · Hôm qua · Hôm kia · Lịch) with selected styling; selected past date shows as chip label; date-picker-inline expands inside the sheet (no second sheet), future days disabled.
UX-DR12: date-banner on Home and Calendar while the sticky date is not today ("Đang ghi cho Thứ Bảy 22/11 · Về hôm nay"); "Về hôm nay" resets the sticky date.
UX-DR13: wallet-selector: defaults via resolveDefaultWallet; inline list on tap; hidden when only one active wallet exists.
UX-DR14: category-chip grid: defaults ordered by usage frequency (expense then income), single select, income chips show "+", last chip "+ Mới" opens category-editor inline and returns with the new category selected; edit mode shows the entry's current (even archived) category selected.
UX-DR15: numpad-key grid (3×4): `000` key for zero-decimal currencies, locale decimal separator for currencies with minor units; backspace, long-press clear; live grouped formatting; max 12 significant digits.
UX-DR16: Calendar: view-toggle (Tuần · Tháng, default week, remembered as `finance.calendarView`), month-switcher (arrows + horizontal swipe, not past current month), summary line "N ngày chưa ghi trong tuần/tháng này" computed within the trackable range.
UX-DR17: day-cell: 44px visual inside a 48dp hit area; shows date and compact day spend; empty past/today cells use the amber open-slot marker; today ringed; future inert; empty → entry sheet with date preset (sticky); filled → Day detail.
UX-DR18: Day detail surface: entries for the date, day total, "+" preset to that date (sticky); empty-state "Chưa có khoản nào ngày này." when last entry deleted.
UX-DR19: Overview surface: month-switcher, in-out-bars (income vs spending, labeled values), ranking-rows sorted descending with proportional bars, trend-chart of daily spending (tap a column → Day detail); charts hidden on empty month with "Chưa có khoản nào trong tháng này."
UX-DR20: Category entries surface: entries of one category in the selected month, grouped by day.
UX-DR21: Wallets surface: Money left headline, "Chuyển tiền" and "+ Thêm ví" actions, wallet-cards (tap → Wallet detail), collapsed "Đã lưu trữ (n)" section; "Chuyển tiền" with only one wallet opens wallet-form with hint "Cần ít nhất 2 ví để chuyển tiền".
UX-DR22: Wallet detail surface: balance, opening balance, start date, the wallet's entries and transfers; edit, archive (disabled unless balance is 0, hint "Chuyển hết tiền sang ví khác trước khi lưu trữ."), unarchive; blocked edits show "Ví này đã lưu trữ. Bỏ lưu trữ để sửa."
UX-DR23: wallet-form: name, type chips (Tiền mặt · Ngân hàng · Ví điện tử), opening balance via numpad (≥ 0), start date chip; Save.
UX-DR24: category-editor: name (unique), type toggle Chi/Thu (fixed after creation), Phosphor icon grid (5 columns).
UX-DR25: Categories surface (Settings → Danh mục): list income and expense categories; add, rename, change icon, archive; delete only if never used; "Khác" cannot be archived or deleted.
UX-DR26: First launch: two setup-steps — (1) language + currency preselected from device, (2) optional "Ví tiền mặt có bao nhiêu?" with numpad and start-date chip, "Xong" / "Bỏ qua"; no tutorial; lands on Home with empty-state "Ghi khoản đầu tiên".
UX-DR27: Settings surface (gear on Home header): settings-rows for language, currency (read-only after setup), theme, Danh mục, Bình chọn, "Dữ liệu của bạn" (data stays on phone, no backup, losing phone loses data), privacy policy link, about.
UX-DR28: (Removed 2026-11-30) Lock screen cut with the app lock.
UX-DR29: Survey: one-time survey-card on Home (timing open) with "Bình chọn" and dismiss ×; Vote surface with vote-form radio options (Gym · Thói quen · Giấc ngủ · Đọc sách · Ghi chú · Khác), optional comment under Khác with unticked consent checkbox, privacy note, "Gửi"; offline error "Chưa gửi được. Thử lại khi có mạng." with retry; after submit shows the choice; card disappears.
UX-DR30: Shared empty-state (one message + one resolving action), toast (2s, Undo for deletes, announced to screen readers), confirm-dialog (native; discard input, delete unused wallet/category, archive wallet) components.
UX-DR31: Platform-native tab bar with four tabs (Trang chủ · Lịch · Tổng quan · Ví); re-tapping the active tab scrolls to top / returns to current month; sheets stack one level deep.
UX-DR32: Voice and microcopy: all strings in vi and en per EXPERIENCE.md Voice and Tone (friendly, no guilt, no AI persona, sentence case, no emoji in system copy); empty days never framed as failure.
UX-DR33: Accessibility floor: TalkBack/VoiceOver labels with role and state; amounts read with sign and currency via formatMoney spoken variant; day-cells read date + "chưa ghi" or total; toasts announced; color never the only income/expense signal; Reduce Motion disables sheet slide and chart animation; focus order follows visual order, entry sheet focus starts on amount; 2px focus ring.
UX-DR34: Interaction & platform: haptic tick on Save and chip selection (expo-haptics); Android back closes top sheet then pops screen; iOS swipe-back and native sheet detents; edge-to-edge with safe areas; small phones (≤ 360dp) scroll the category grid horizontally in two rows; portrait only.

### FR Coverage Map

FR1: Epic 1 - Log income/expense with only amount required
FR2: Epic 1 - ≤ 3 taps entry from Home
FR3: Epic 1 - Date chips + sticky date
FR4: Epic 2 - Week/month backfill grid
FR5: Epic 3 - Multiple wallets with opening balance and start date
FR6: Epic 3 - Archive wallet only at 0 balance
FR7: Epic 3 - Transfers between wallets
FR8: Epic 1 (defaults, fallback Khác, inline create) + Epic 4 (category management screen)
FR9: Epic 1 - Home figures (Money left, Money spent)
FR10: Epic 4 - Monthly overview, charts, ranking
FR11: Epic 1 - Generic tracker core
FR12: Epic 5 - Next-tracker survey with consented comment
FR13: Removed from v1 (app lock cut)
FR14: Epic 1 - App-wide currency at first launch
FR15: Epic 1 - Vietnamese and English UI

## Epic List

### Epic 1: Fast entry in ≤ 3 taps
A new user installs Trabit, picks language and currency, and logs income and expenses in three taps with a sticky date; Home shows Money left, Money spent this month and recent entries grouped by day, with edit, delete and undo. The founder can use the app daily from the end of this epic.
**FRs covered:** FR1, FR2, FR3, FR8 (defaults, fallback, inline create), FR9, FR11, FR14, FR15
**Notes:** Story 1 is the Expo SDK 58 starter. CI quality gates live here (module boundaries, deps allowlist, migration upgrade test, cold-start measurement, vi/en key parity). `FeedRow` ships with its transfer variant from the start (AD-21).

### Epic 2: Backfill from the calendar
The user sees which days are unlogged on a week or month grid, taps an empty day to log on that date, and reviews or fixes any day in Day detail.
**FRs covered:** FR4

### Epic 3: Multiple wallets and transfers
The user keeps cash, bank and e-wallet balances with opening balances and start dates, moves money between them without it counting as spending, and archives emptied wallets.
**FRs covered:** FR5, FR6, FR7

### Epic 4: Monthly overview and category management
The user sees income vs spending, the spending ranking by category and daily spending for any month, drills into a category, and manages categories (rename, icon, archive).
**FRs covered:** FR10, FR8 (management screen)

### Epic 5: Next-tracker survey and data transparency
The user votes for the next tracker (with an optional consented comment), the founder reads results from the worker, and Settings explains plainly where the data lives.
**FRs covered:** FR12

### Epic 6: Launch on Google Play and the App Store
Anyone can download Trabit from both stores, with a privacy policy and correct store privacy labels.
**NFRs covered:** NFR2 (release check), NFR12, NFR13 (backup verification)

## Epic 1: Fast entry in ≤ 3 taps

A new user installs Trabit, picks language and currency, and logs income and expenses in three taps with a sticky date; Home shows Money left, Money spent this month and recent entries grouped by day, with edit, delete and undo.

### Story 1.1: Project starter and CI quality gates

As the founder-developer,
I want a Trabit codebase created from the Expo SDK 58 starter with the spine's structure and CI gates in place,
So that every later story builds on the agreed stack and is checked automatically from day one.

**Acceptance Criteria:**

**Given** an empty repository
**When** the project is created
**Then** it uses Expo SDK 58.1.0 managed workflow with expo-router, TypeScript ~6.0.3, React 19.3.0 and React Native 0.88.1, pinned as in the spine Stack table
**And** no `ios/` or `android/` folders are committed, and `eas.json` defines `development`, `preview` and `production` profiles

**Given** the source tree
**When** a developer inspects it
**Then** it contains `app/`, `src/core/{domain,app,infra}`, `src/trackers/finance/{domain,app,infra,ui}`, `src/survey/{domain,app,ui}`, `src/platform/{db,net,i18n,format}`, `src/ui`, `locales/{vi,en}.json` and `deps-allowlist.json`
**And** `react-native-get-random-values` is the first import of the app entry

**Given** the ESLint config
**When** code violates the AD-2 import matrix, calls `fetch`/`XMLHttpRequest` outside `src/survey`/`platform/net`, imports React/RN/Expo/drizzle in any `domain/`, or imports the `phosphor-react-native` package root
**Then** lint fails in CI

**Given** the CI pipeline
**When** a pull request runs
**Then** it runs type-check, lint, jest-expo tests, a runtime-dependency check against `deps-allowlist.json`, and a vi/en locale key-parity check, and fails on any violation
**And** `expo-updates`, analytics, telemetry, crash SDKs, `expo-local-authentication` and `expo-screen-capture` are absent from the allowlist

**Given** the lint, allowlist and locale-parity gates
**When** CI runs against committed known-bad fixtures (a `fetch` in a tracker module, React imported in `domain/`, a cross-module import, a banned package, a missing `en` key)
**Then** each gate is proven to fail on its fixture (TEA P0-015, P1-003)

**Given** the jest coverage report
**When** CI runs
**Then** it fails if line coverage drops below 90 % on `src/core/domain` and `src/trackers/finance/domain`, or below 80 % overall (TEA quality gate)

### Story 1.2: Local database and generic tracker core

As a user,
I want Trabit to keep my data in a local database that survives app updates safely,
So that my records are always on my phone and never lost to a failed upgrade.

**Acceptance Criteria:**

**Given** the app starts
**When** the database opens
**Then** it is opened with `openDatabaseSync(name, { enableChangeListener: true })` and the core tables `tracker`, `entry` and `setting` exist with UUIDv7 text ids and `created_at`/`updated_at` columns (AD-3, AD-8)
**And** `entry` has `occurred_on`, `value` INTEGER, nullable `kind`, nullable `subject_key`, note and `deleted_at`

**Given** a pending migration
**When** the app starts
**Then** the DB file is copied to `trabit.db.bak` before migrating, migrations run via `useMigrations` before any route renders, and a failure shows a blocking error screen with retry (AD-19)

**Given** CI
**When** the pipeline runs
**Then** `drizzle-kit check` passes and an upgrade test migrates a fixture of every released schema to the current one (TEA P0-001)

**Given** `platform/db`
**When** jest runs in Node
**Then** `runInTransaction`, repositories, `ensureSeeded` and the real `drizzle/` migrations run against a Node SQLite driver with a fresh in-memory DB per test, so commands are integration-tested without a device (TEA TC-2)

**Given** a migration that is forced to fail in a test
**When** startup runs it
**Then** `trabit.db.bak` equals the pre-migration file, the blocking retry screen shows and no route renders (TEA P0-002)

**Given** the locked finance tracker
**When** any caller asks `core/app` to change its privacy
**Then** it is rejected (AD-15, TEA P1-005)

**Given** startup after migrations
**When** `ensureSeeded(tx)` runs twice
**Then** exactly one finance tracker exists (`module_key = 'finance'`, `primitive = 'amount'`, `privacy = 'private'`, `privacy_locked = true`) (AD-15, AD-18)
**And** a core command defining a tracker of another primitive (e.g. Duration) succeeds without touching finance tables (CAP-8)

**Given** the settings port
**When** a module reads or writes a setting
**Then** only keys declared in `core/domain/settings-keys.ts` are accepted, namespaced `<module>.<key>`

**Given** the app config
**When** a preview build is produced
**Then** `android.allowBackup` is `false` and on iOS the SQLite directory is marked excluded from backup at startup (AD-20)
**And** a unit test asserts the app-config value and that the iOS exclusion is set before the database opens (TEA P0-017)

### Story 1.3: Visual foundation, language and formatting

As a user,
I want the app to look like a clean notebook in my language and show amounts the way I read them,
So that it feels familiar and readable from the first screen.

**Acceptance Criteria:**

**Given** DESIGN.md tokens
**When** the theme module loads
**Then** every color token has light and dark values, typography roles use Inter with tabular figures on amount roles, and spacing/radius tokens are the only layout constants (UX-DR1–UX-DR3)
**And** the theme follows the system light/dark setting

**Given** the app binary
**When** it is built
**Then** Inter 400/500/600 are embedded through the `expo-font` config plugin (object form on Android) and no font is fetched at runtime (AD-14)

**Given** a device whose locale starts with `vi`
**When** the app first opens
**Then** the UI is in Vietnamese; on any other locale it is in English (AD-12)

**Given** `platform/format`
**When** `formatMoney` is called for VND in vi
**Then** `full` gives `1.250.000 ₫`, `compact` gives `35k` for 35000 and `1,2tr` for 1200000, `spoken` gives a screen-reader string with sign and currency, and the minus sign is U+2212
**And** unit tests pin these outputs per locale, including a currency with minor units (e.g. USD `$12.50`)

**Given** the root layout
**When** the app opens
**Then** a platform-native tab bar shows the Home tab ("Trang chủ") on the dot-grid paper canvas (UX-DR4, UX-DR31)

**Given** the app shell
**When** it runs on either platform
**Then** it is portrait-only and edge-to-edge with safe-area insets; Android system back closes the top sheet then pops the screen; iOS uses swipe-back and native sheet detents; sheets stack one level deep (UX-DR34)

**Given** any interactive component
**When** it receives keyboard, switch-access or screen-reader focus
**Then** it shows the 2px focus ring, exposes role and state to TalkBack/VoiceOver, and focus order follows visual order (UX-DR33)

**Given** the locale files
**When** strings are added in any story
**Then** they follow EXPERIENCE.md Voice and Tone (friendly, no guilt, no AI persona, sentence case, no emoji in system copy), and a review checklist for new strings lives beside `locales/` (UX-DR32)

### Story 1.4: First launch setup

As a new user,
I want to choose my language and currency and optionally say how much cash I have,
So that the app is ready to use in under a minute without an account or tutorial.

**Acceptance Criteria:**

**Given** `core.setupDoneAt` is absent
**When** the app opens
**Then** setup step 1 shows language (preselected from the device) and currency (default VND) (UX-DR26)
**And** nothing is persisted until setup completes

**Given** step 2 "Ví tiền mặt có bao nhiêu?"
**When** the user enters an amount with the numpad and taps "Xong", or taps "Bỏ qua"
**Then** `completeSetup` writes `core.language`, `core.currency`, the `cash` wallet (`fin_wallet` created by this story with key, name, type `cash`, opening balance ≥ 0, start date default today), `core.installedOn` and `core.setupDoneAt` in one transaction (AD-18)
**And** "Bỏ qua" creates the wallet with a 0 opening balance

**Given** the app is killed during setup
**When** it reopens
**Then** setup starts again from step 1 and no wallet or currency exists

**Given** a wallet exists
**When** any command tries to change the currency
**Then** it is rejected (AD-5)

**Given** setup completed
**When** Home opens
**Then** it shows the empty-state "Ghi khoản đầu tiên"

### Story 1.5: Log an expense or income from Home

As a user,
I want to tap +, type the amount, pick a category and save,
So that logging a purchase takes three taps.

**Acceptance Criteria:**

**Given** startup seeding
**When** `ensureSeeded` runs
**Then** `fin_category` and `fin_entry` exist and the default categories are seeded by stable key with i18n labels: Ăn uống, Đi lại, Mua sắm, Hóa đơn, Giải trí (expense), Lương / Thu nhập (income) and `other` "Khác" (expense) (FR8)

**Given** Home
**When** the user taps the add-button
**Then** the entry sheet opens with the amount focused on the numpad, the default wallet from `resolveDefaultWallet`, and the category-chip grid (expense then income, ordered by usage) (UX-DR8, UX-DR9, UX-DR13, UX-DR14)

**Given** a zero-decimal currency
**When** the user types on the numpad
**Then** the bottom row shows `000` · 0 · backspace, input is held as a canonical buffer and parsed with `parseMoney(buffer, exponent)`, the display is live-grouped, and input stops at 12 significant digits; for a currency with minor units the decimal separator replaces `000` and allows at most the currency's decimals (UX-DR15, AD-5)

**Given** an amount > 0 and a selected category
**When** the user taps Lưu
**Then** `logEntry` creates the `entry` + `fin_entry` in one transaction with `kind` from the category, writes `finance.lastWalletId`, closes the sheet, shows the "Đã lưu" toast and fires a light haptic (FR1)
**And** from Home this takes exactly three taps: add-button, category, Lưu (FR2)

**Given** no category selected
**When** the user saves
**Then** the entry is filed under `other` "Khác" as an expense (AD-10)

**Given** amount is 0 or empty
**When** the sheet is shown
**Then** Lưu is disabled

**Given** the numpad reducer and `parseMoney`
**When** unit tests run
**Then** they cover exponent 0 (VND) and 2 (USD), decimal separator, backspace, leading zeros, the fraction cap and the 12-digit limit, and `parseMoney` never reads a display string (TEA P0-003, P0-004)

**Given** `logEntry`
**When** it is called with a future date, an archived wallet, an amount ≤ 0 or above `MAX_AMOUNT_MINOR`, or a note over `NOTE_MAX_CHARS`
**Then** each returns `{ok:false}` with its own namespaced code and writes nothing (TEA P0-006, P3-002)
**And** when a repository write fails inside the transaction, neither `entry` nor `fin_entry` is persisted (AD-16, TEA P0-005)

**Given** a development build
**When** the Maestro flow `log-entry` runs
**Then** it saves an entry from Home in exactly three taps using the `testID`s `home.add`, `entry.numpad.<key>`, `entry.category.<key>` and `entry.save` (TEA TC-3, P1-017)

**Given** a phone ≤ 360dp wide
**When** the entry sheet renders
**Then** the category-chip grid scrolls horizontally in two rows and numpad keys stay ≥ 48dp (UX-DR34)

**Given** the entry sheet is open
**When** focus starts or a chip is selected
**Then** focus starts on the amount, and chip selection fires a light haptic (UX-DR33, UX-DR34)

### Story 1.6: Date chips and sticky date

As a user who logs in batches,
I want to pick a past date once and keep it for the next entries,
So that backfilling several purchases for one day doesn't mean choosing the date each time.

**Acceptance Criteria:**

**Given** the entry sheet
**When** it opens
**Then** a date-chip row shows Hôm nay · Hôm qua · Hôm kia · Lịch with the current sticky date selected (UX-DR11)

**Given** the user taps "Lịch"
**When** the inline month picker expands inside the sheet
**Then** future days are disabled, and tapping a day selects it, collapses the picker and shows that date as the chip label

**Given** a date selected in create mode
**When** the user logs 5 entries in a row
**Then** all 5 get that date and the date was selected once (FR3)
**And** the sticky date lives only in `finance/ui/sticky-date` and is written on selection, not on save (AD-7)

**Given** a sticky date that is not today
**When** Home is shown
**Then** the date-banner "Đang ghi cho <date> · Về hôm nay" is visible, and "Về hôm nay" resets it (UX-DR12)

**Given** a sticky past date
**When** the app cold-starts, or returns to the foreground on a new calendar day, or midnight passes while open
**Then** the sticky date resets to today via `calendar.onDayChange`

**Given** any command
**When** `occurred_on` is later than `calendar.today()`
**Then** it is rejected

**Given** `core/domain/calendar`
**When** tests run
**Then** the clock (now and time zone) is injectable and `onDayChange` can be triggered from a test; no production code derives a date from `toISOString()` (TEA TC-1)
**And** unit tests cover today at UTC+7 between 00:00 and 06:59, month, year and leap-day edges, and Monday-start weeks (TEA P0-012, P0-013)

**Given** the sticky-date store
**When** unit tests run
**Then** every listed writer sets it, edit mode neither reads nor writes it, and it resets on cold start and on `onDayChange` (TEA P1-006)
**And** a Maestro flow logs 5 entries on one past date with a single date selection (TEA P1-019)

### Story 1.7: Home figures and recent feed

As a user,
I want Home to show how much I have left, how much I spent this month, and my recent entries by day,
So that I see the big picture the moment I open the app.

**Acceptance Criteria:**

**Given** entries exist
**When** Home renders
**Then** "Còn lại" equals the sum of non-deleted wallet balances and "Đã chi tháng này" equals the sum of this month's expense entries, computed live, never stored (FR9, AD-6, UX-DR5)
**And** the data comes from one `useHomeData()` query-builder hook and updates after any save without restart

**Given** the feed
**When** it is built
**Then** rows use the shared `FeedRow` union (`entry | transfer`) and `groupByDay`, the window covers the last 7 logged days, each day-group-header shows the day total (expense only, whole day), and entry-rows show icon, label, wallet meta and signed amount (AD-21, UX-DR6, UX-DR7)
**And** unit tests cover `groupByDay` and day totals with transfer fixtures, which never count toward totals

**Given** the finance `domain/` figure functions
**When** table-driven unit tests run over mixed rows (opening balances, income, expense, transfers in and out, tombstoned rows, archived wallets)
**Then** wallet balance, Money left (equal to the Wallets total) and Spent this month (local month, expense only) match hand-computed values (TEA P0-007, P0-008, P0-009)

**Given** setup completed with an opening balance and no entries
**When** Home renders
**Then** "Còn lại" equals that opening balance and "Đã chi tháng này" is 0

**Given** a large amount
**When** a headline figure renders
**Then** it shrinks to fit one line and digits are never truncated

**Given** "Đã chi tháng này"
**When** the user taps it
**Then** nothing breaks (the Overview link is added in Epic 4); "Còn lại" likewise until Epic 3

**Given** a release build on a low-end Android device
**When** cold start is measured with ~1,000 entries
**Then** Home is interactive in < 1 s, the measurement procedure is documented, and no network call or chart code is on the cold path (NFR2, AD-14)
**And** the reference device model is named in the release checklist and the figure is the median of 5 cold starts (TEA TC-7, P1-020)

### Story 1.8: Edit, delete and undo entries

As a user,
I want to fix or remove an entry and undo a mistaken delete,
So that my numbers stay right without fear of losing data.

**Acceptance Criteria:**

**Given** an entry-row
**When** the user taps it
**Then** the entry sheet opens in edit mode with the entry's amount, date (not touching the sticky store), wallet and current category selected even if archived, plus a Delete action

**Given** edit mode
**When** the user changes fields and saves
**Then** the edit command re-derives `kind` and `subject_key` and bumps `updated_at` in one transaction; a missing category means unchanged (AD-10, AD-17)

**Given** an entry-row
**When** the user swipes left
**Then** `deleteEntry` sets `deleted_at` immediately and a 2 s toast offers "Hoàn tác"

**Given** the undo toast
**When** the user taps "Hoàn tác"
**Then** `restoreEntry` clears `deleted_at` on the same id and the figures return to their previous values
**And** if restore fails validation, the toast shows the error code's message

**Given** unsaved input in the sheet
**When** the user swipes the sheet down
**Then** a confirm-dialog asks "Bỏ khoản này?" (UX-DR30)

**Given** a local write fails
**When** the user saves
**Then** the sheet stays open with input intact and shows "Chưa lưu được. Thử lại."

### Story 1.9: Create a category from the entry sheet

As a user,
I want to add a missing category without leaving the entry,
So that new kinds of spending don't slow me down.

**Acceptance Criteria:**

**Given** the category-chip grid
**When** the user taps "+ Mới"
**Then** the category-editor opens inline (name, Chi/Thu toggle, Phosphor icon grid) without stacking a second sheet (UX-DR24)

**Given** a valid name
**When** the user saves
**Then** `createCategory` commits immediately, the editor closes, and the new category is selected in the entry sheet (AD-10)
**And** its kind is fixed from then on, and its entries count on the matching side of income/expense

**Given** a name matching an active category of the same kind in either locale, case-insensitively
**When** the user saves
**Then** it is rejected with an inline message

**Given** the user discards the entry afterwards
**When** they reopen the sheet
**Then** the new category is still available

### Story 1.10: Basic settings

As a user,
I want to change language and theme and see my currency,
So that the app fits me.

**Acceptance Criteria:**

**Given** Home
**When** the user taps the gear in the header
**Then** Settings opens, composed in an `app/` route (AD-21), with settings-rows for language, theme, currency and about (UX-DR27)

**Given** the language row
**When** the user switches vi ↔ en
**Then** all UI strings, default category names and formats update immediately and `core.language` persists

**Given** the theme row
**When** the user picks System / Light / Dark
**Then** the app applies it immediately and `core.theme` persists across restarts

**Given** the currency row
**When** the user views it
**Then** it is read-only and shows the currency chosen at setup

## Epic 2: Backfill from the calendar

The user sees which days are unlogged on a week or month grid, taps an empty day to log on that date, and reviews or fixes any day in Day detail.

### Story 2.1: Calendar tab with week and month grid

As a user who logs in batches,
I want a calendar that shows which days I haven't logged,
So that I can see at a glance what to catch up on.

**Acceptance Criteria:**

**Given** the tab bar
**When** the app opens
**Then** a "Lịch" tab is present after "Trang chủ" and shows the Calendar on the dot-grid canvas with the add-button and, when the sticky date is not today, the date-banner (UX-DR8, UX-DR12, UX-DR31)

**Given** the Calendar
**When** it renders
**Then** a view-toggle "Tuần · Tháng" defaults to week, and the last choice persists as `finance.calendarView` (UX-DR16)
**And** the month-switcher moves by week or month with arrows or horizontal swipe and cannot go past the current period

**Given** the grid (weeks start Monday)
**When** day-cells render
**Then** each shows its date and compact day spend (`35k`, `1,2tr` via `formatMoney` compact); past days and today with no entries or transfers inside the trackable range show the amber open-slot marker; today is ringed; future days are inert; days before the trackable range are plain (UX-DR17, AD-6)
**And** each cell has a 48dp hit area with the grid's 8px side margins on a 360dp-wide phone

**Given** the current week or month
**When** the summary line renders
**Then** it reads "N ngày chưa ghi trong tuần này" / "…tháng này" counting only unlogged days inside the trackable range, and never uses failure styling

**Given** a screen reader
**When** focus lands on a day-cell
**Then** it reads the date and either "chưa ghi" or the spoken day total (UX-DR33)

### Story 2.2: Backfill by tapping an empty day

As a user,
I want to tap an empty day and log straight into it,
So that a week of catch-up takes minutes.

**Acceptance Criteria:**

**Given** an empty past day or today
**When** the user taps its day-cell
**Then** the entry sheet opens with that date selected and written to the sticky date store (AD-7)

**Given** the user saves an entry from that sheet
**When** the sheet closes
**Then** the Calendar is visible again, the cell shows its new compact total, its marker is gone, and the summary count decreases

**Given** the sheet reopened with the add-button
**When** the user logs more entries
**Then** they keep the same date until the user picks another day or the sticky date resets

**Given** a test scenario of 3 empty days with 3 entries each
**When** a tester backfills them via the Calendar
**Then** it takes ≤ 3 taps per entry plus one tap per day and completes in under 5 minutes for a week (FR4, NFR14)

### Story 2.3: Day detail

As a user,
I want to open a day and see, add or fix its entries,
So that I can correct a past day without hunting through lists.

**Acceptance Criteria:**

**Given** a day-cell with entries or transfers
**When** the user taps it
**Then** Day detail opens with the date, the day total (expense only) and all of that day's rows via `FeedRow` + `groupByDay` (UX-DR18, AD-21)

**Given** Day detail
**When** the user taps "+"
**Then** the entry sheet opens with that date selected and made sticky

**Given** an entry-row in Day detail
**When** the user taps it or swipes it
**Then** edit, delete and undo behave as in Story 1.8

**Given** the user deletes the last entry of the day
**When** the list empties
**Then** Day detail shows "Chưa có khoản nào ngày này." with "+", and the day-cell becomes an empty day

## Epic 3: Multiple wallets and transfers

The user keeps cash, bank and e-wallet balances with opening balances and start dates, moves money between them without it counting as spending, and archives emptied wallets.

### Story 3.1: Wallets tab and adding a wallet

As a user with cash, a bank account and an e-wallet,
I want to add each as a wallet with its starting balance,
So that Trabit matches where my money actually is.

**Acceptance Criteria:**

**Given** the tab bar
**When** the app opens
**Then** a "Ví" tab shows Money left ("Còn lại") as a headline-figure, "Chuyển tiền" and "+ Thêm ví" actions, and one wallet-card per active wallet with name, type icon and balance (UX-DR21)
**And** tapping "Còn lại" on Home now opens the Ví tab (UX-DR5)

**Given** "+ Thêm ví"
**When** the wallet-form is submitted with a name, a type (Tiền mặt · Ngân hàng · Ví điện tử, stored as `cash|bank|ewallet`), an opening balance ≥ 0 from the numpad and a start date
**Then** `createWallet` stores it and Money left increases by the opening balance (FR5, UX-DR23, AD-5)
**And** a negative opening balance cannot be entered

**Given** two or more active wallets
**When** the entry sheet opens
**Then** the wallet-selector is visible, preselects `resolveDefaultWallet` (last-used if active, else oldest active), and lets the user pick another (UX-DR13, AD-9)

**Given** an entry dated before its wallet's start date
**When** it is saved
**Then** it is accepted and counts in spending figures but not in that wallet's balance, which the opening balance already covers (AD-6)

**Given** any wallet
**When** its balance is computed
**Then** it equals opening balance + its income − its expenses dated on or after its start date, and the Ví total equals Money left on Home

### Story 3.2: Wallet detail and editing a wallet

As a user,
I want to open a wallet to see its balance and history and fix its details,
So that I can check one account against my bank app.

**Acceptance Criteria:**

**Given** a wallet-card
**When** the user taps it
**Then** Wallet detail shows balance, opening balance, start date and that wallet's rows via `FeedRow` + `groupByDay` (UX-DR22)

**Given** Wallet detail
**When** the user edits name, type, opening balance or start date
**Then** the balance is recomputed and history is untouched; a later start date only moves which rows the balance counts (AD-6)

**Given** the seeded `cash` wallet
**When** the user has not renamed it
**Then** its name follows the UI language (i18n `finance.wallet.cash`); once renamed, the user's name wins

### Story 3.3: Transfer money between wallets

As a user who withdraws cash or tops up an e-wallet,
I want to record the move between wallets,
So that both balances are right and it doesn't count as spending.

**Acceptance Criteria:**

**Given** two or more active wallets
**When** the user taps "Chuyển tiền"
**Then** the transfer-sheet opens (created with `fin_transfer` in this story) with From preselected by `resolveDefaultWallet`, To, amount numpad, date chips sharing the sticky date store, optional note, and the helper "Chuyển tiền không tính là chi tiêu." (UX-DR10, AD-4, AD-7)

**Given** From equals To or amount is 0
**When** the sheet is shown
**Then** Lưu is disabled and To shows "Chọn ví khác" when the wallets match

**Given** a valid transfer
**When** the user saves
**Then** From decreases and To increases by the amount, Money left is unchanged, and Money spent, day totals and every income/expense figure are unchanged (FR7)
**And** an integration test confirms `transferBetweenWallets` creates no core `entry` row and rejects From = To at the command level, not only in the UI (AD-4, TEA P0-010)
**And** the transfer appears in Home, Day detail and both wallets' detail as a transfer FeedRow with `→` and the neutral transfer color, and `useHomeData` now tracks `fin_transfer`

**Given** a transfer row
**When** the user taps it or swipes it
**Then** it opens the transfer-sheet in edit mode, or is deleted with an undo toast that calls `restoreTransfer` on the same id (AD-17)

**Given** a day with only a transfer
**When** the Calendar renders
**Then** that day counts as logged (AD-6)

**Given** only one active wallet
**When** the user taps "Chuyển tiền"
**Then** the wallet-form opens with the hint "Cần ít nhất 2 ví để chuyển tiền"

### Story 3.4: Archive, unarchive and delete wallets

As a user who closed an account,
I want to put an emptied wallet away without losing its history,
So that my wallet list stays clean.

**Acceptance Criteria:**

**Given** a wallet with balance 0
**When** the user taps "Lưu trữ" and confirms
**Then** it moves to a collapsed "Đã lưu trữ (n)" section, disappears from the wallet-selector and transfer-sheet, and its past rows stay visible in lists (FR6, UX-DR21)

**Given** a wallet with a non-zero balance
**When** Wallet detail renders
**Then** "Lưu trữ" is disabled with the hint "Chuyển hết tiền sang ví khác trước khi lưu trữ."

**Given** an archived wallet
**When** any edit, delete, restore or new row would change its balance, or its opening balance is edited
**Then** the command is rejected with `finance.walletArchived` and the UI shows "Ví này đã lưu trữ. Bỏ lưu trữ để sửa." (AD-6)
**And** integration tests cover each command (entry and transfer create, edit, delete and restore, and the opening-balance edit) against an archived wallet (TEA P0-011, P1-008)

**Given** an archived wallet
**When** the user taps "Bỏ lưu trữ"
**Then** it returns to the active list and selectors

**Given** a wallet never referenced by any entry or transfer (live or deleted)
**When** the user deletes it and confirms
**Then** it is tombstoned; a referenced wallet offers only archive (AD-17)

**Given** `finance.lastWalletId` points to an archived or deleted wallet
**When** the entry sheet opens
**Then** `resolveDefaultWallet` falls back to the oldest active wallet

## Epic 4: Monthly overview and category management

The user sees income vs spending, the spending ranking by category and daily spending for any month, drills into a category, and manages categories.

### Story 4.1: Overview tab with income vs spending

As a user,
I want to see this month's income against my spending,
So that I know whether I'm living within my means.

**Acceptance Criteria:**

**Given** the tab bar
**When** the app opens
**Then** a "Tổng quan" tab is present between "Lịch" and "Ví", and tapping "Đã chi tháng này" on Home opens it on the current month (UX-DR5, UX-DR31)

**Given** Overview
**When** it renders a month
**Then** a month-switcher (arrows + swipe, not past the current month) and in-out-bars show income and spending with labeled values; both exclude transfers and equal the sums of that month's income and expense entries (FR10, UX-DR19)
**And** the current month follows `calendar.onDayChange`

**Given** a month with no entries
**When** Overview renders
**Then** charts are hidden and "Chưa có khoản nào trong tháng này." is shown with a link to the entry sheet

**Given** cold start
**When** the app opens on Home
**Then** chart code (react-native-gifted-charts) is not loaded until Overview is first opened (AD-14)

**Given** Reduce Motion is on
**When** charts render
**Then** they appear without animation (UX-DR33)

### Story 4.2: Spending ranking and category entries

As a user,
I want to see which categories ate my money and open one,
So that I know exactly where to cut back.

**Acceptance Criteria:**

**Given** Overview for a month with expenses
**When** the ranking renders
**Then** each ranking-row shows category name, amount and percent of the month's spending, sorted by amount descending, with a bar proportional to its share; percentages sum to 100 (±1 rounding) and the total equals Money spent for that month (CAP-7)

**Given** an archived category with entries that month
**When** the ranking renders
**Then** it still appears under its name

**Given** a ranking-row
**When** the user taps it
**Then** Category entries opens listing that category's entries in that month grouped by day via `FeedRow` + `groupByDay`, with edit/delete/undo as in Story 1.8 (UX-DR20)

**Given** a user-created income category
**When** entries are logged in it
**Then** they count on the income side of in-out-bars and never in the spending ranking (FR8)

### Story 4.3: Daily spending trend

As a user,
I want to see my spending day by day across the month,
So that I can spot spikes and jump to the day behind them.

**Acceptance Criteria:**

**Given** Overview for a month
**When** the trend-chart renders
**Then** it shows one column per day of daily expense totals (Day total definition), today's column outlined, future days empty, axis labels via `formatMoney` compact (UX-DR19, AD-12)

**Given** a column
**When** the user taps it
**Then** Day detail opens for that date

**Given** a screen reader
**When** the chart is focused
**Then** each column is reachable and reads its date and spoken total

### Story 4.4: Manage categories

As a user,
I want to rename, re-icon, archive or remove categories,
So that the chip grid fits how I spend.

**Acceptance Criteria:**

**Given** Settings
**When** the user taps "Danh mục"
**Then** the Categories surface lists active income and expense categories, plus archived ones in a separate section, with "+ Mới" (UX-DR25)

**Given** a category
**When** the user renames it or changes its icon via the category-editor
**Then** the change applies everywhere; a renamed default no longer follows the UI language; the kind cannot be changed (AD-10)

**Given** a category in use
**When** the user archives it and confirms
**Then** it disappears from the chip grid but past entries keep it in lists and the ranking; it can be unarchived

**Given** a category never referenced by any entry (live or deleted)
**When** the user deletes it and confirms
**Then** it is tombstoned; a referenced category offers only archive (AD-17)

**Given** "Khác"
**When** the Categories surface renders
**Then** it has no archive or delete action, and `domain/` rejects such commands from any caller

## Epic 5: Next-tracker survey and data transparency

The user votes for the next tracker (with an optional consented comment), the founder reads results from the worker, and Settings explains plainly where the data lives.

### Story 5.1: Survey worker and results for the founder

As the founder,
I want a tiny endpoint that collects anonymous votes and consented comments,
So that users decide which tracker comes next.

**Acceptance Criteria:**

**Given** `survey-worker/`
**When** it is deployed with wrangler
**Then** a production worker + D1 and a separate preview worker + D1 exist; `development` and `preview` app builds point at preview, `production` at production (AD-11)

**Given** `POST /v1/vote` with `{surveyId, choice, comment?}`
**When** `surveyId` and `choice` match the worker's copy of the bundled option list and `comment` is absent or ≤ 200 characters
**Then** the worker increments the count for that option, stores the comment separately as `{surveyId, text}` with at most day-level date, and returns `204`
**And** any other body, unknown option or oversized comment returns `4xx` and stores nothing

**Given** any request
**When** it is handled
**Then** no IP, header or request log is persisted and Workers Logs/observability is disabled

**Given** `GET /v1/results` with the bearer secret from the worker environment
**When** the founder calls it
**Then** it returns counts per option and the consented comments; without the secret it returns `401`

**Given** the worker test suite
**When** it runs in CI against `wrangler dev` with a local D1
**Then** API tests cover the 204, 4xx and 401 cases above and assert that the stored comment has only `{surveyId, text}` with a day-level date (TEA P1-016, P2-006)

### Story 5.2: Vote for the next tracker in the app

As a user,
I want to vote for what Trabit should track next and optionally say why,
So that the app grows in the direction I need.

**Acceptance Criteria:**

**Given** Settings
**When** the user taps "Bình chọn"
**Then** the Vote surface shows the vote-form: Gym · Thói quen · Giấc ngủ · Đọc sách · Ghi chú · Khác as single-choice rows, a privacy note "Chỉ gửi lựa chọn của bạn, ẩn danh." and "Gửi" (UX-DR29)

**Given** "Khác" is selected
**When** the user types a comment (≤ 200 characters)
**Then** a consent checkbox appears, unticked: "Gửi kèm ý kiến này lên máy chủ (nội dung sẽ rời khỏi điện thoại)", and the privacy note adds "và ý kiến bạn đã đồng ý gửi" only when ticked

**Given** the user taps "Gửi"
**When** the request is sent through `platform/net` from `src/survey` only
**Then** the body is `{surveyId, choice}` plus `comment` only if the box is ticked; nothing else is sent; without the tick the text is discarded (FR12, AD-11)
**And** a unit test pins the exact request body for the ticked and unticked cases (TEA P0-014)

**Given** a `204`
**When** the response arrives
**Then** `survey.voted.<id>` and `survey.choice.<id>` are saved, the surface shows "Cảm ơn! Bạn đã chọn <choice>." and later visits show the choice instead of the form (one vote per install)

**Given** no network or a `4xx`/`5xx`
**When** the user submits
**Then** "Chưa gửi được. Thử lại khi có mạng." shows with a retry button, the choice is kept, and nothing is retried in the background

### Story 5.3: Survey card on Home

As a user who has used Trabit for a while,
I want a one-time nudge to vote,
So that I know my opinion shapes the app.

**Acceptance Criteria:**

**Given** `core.installedOn` is at least 14 days ago, no vote has been sent and `survey.cardDismissed.<id>` is unset
**When** Home renders
**Then** a survey-card "Trabit nên theo dõi gì tiếp theo?" appears at the bottom of the feed in a slot composed by the Home route (AD-21), with "Bình chọn" and a dismiss `×` (UX-DR29)

**Given** the card
**When** the user taps "Bình chọn"
**Then** the Vote surface opens

**Given** the card
**When** the user taps `×`
**Then** `survey.cardDismissed.<id>` is saved and the card never returns; Vote stays reachable from Settings

**Given** a vote has been sent
**When** Home renders
**Then** the card is not shown
**And** the survey module never reads finance data

### Story 5.4: "Dữ liệu của bạn" and the privacy policy

As a user trusting Trabit with my money data,
I want a plain explanation of where my data lives and a privacy policy,
So that I know what is and isn't protected.

**Acceptance Criteria:**

**Given** Settings
**When** the user taps "Dữ liệu của bạn"
**Then** a screen states in vi/en: data stays on this phone; there is no backup in v1 and OS backup is off; losing or resetting the phone loses the data; the only thing ever sent is the survey vote and a comment only if the user agrees (UX-DR27)

**Given** the privacy policy
**When** it is published as a static page on Cloudflare Pages in vi and en
**Then** it covers financial data stored only on device, no analytics/crash SDKs, the anonymous vote and the consented comment, and how to contact support (NFR12)
**And** Settings links to it from a "Chính sách riêng tư" row

## Epic 6: Launch on Google Play and the App Store

Anyone can download Trabit from both stores, with a privacy policy and correct store privacy labels.

### Story 6.1: Release build and pre-release checks

As the founder,
I want a repeatable production build with every pre-release check passing,
So that what reaches users is fast, private and upgrade-safe.

**Acceptance Criteria:**

**Given** the `production` EAS profile
**When** a release is built
**Then** the app version follows semver in the app config, build numbers auto-increment, signing credentials are EAS-managed, and the build points at the production survey worker

**Given** a release candidate
**When** the pre-release checklist runs
**Then** it records: Home interactive in < 1 s on a low-end Android release build (NFR2); `android.allowBackup=false` and the iOS DB backup exclusion verified on the preview build (NFR13, AD-20); the migration upgrade test from every released schema passing (AD-19); vi/en key parity and the deps allowlist passing in CI
**And** a failed check blocks the release

**Given** a release candidate
**When** it is about to be promoted
**Then** a seeded fixture DB of its schema is saved to `drizzle/fixtures/<version>.db` for future upgrade tests (TEA TC-4)
**And** a network capture of the preview build during the full smoke run shows `POST /v1/vote` as the only outbound request (TEA TC-5, P0-016)
**And** the backup check is scripted: on Android, `allowBackup=false` in the merged manifest; on iOS, a debug-only read of `NSURLIsExcludedFromBackupKey` on the database directory (TEA TC-6, P0-018)
**And** the results are recorded under `release/<version>/`

**Given** a hotfix is needed
**When** the founder ships it
**Then** it goes out as a new store build (there is no OTA path)

### Story 6.2: Publish on Google Play

As an Android user,
I want to find and install Trabit on Google Play,
So that I can start tracking my money.

**Acceptance Criteria:**

**Given** the Play Console
**When** the listing is created
**Then** the name "Trabit" is confirmed available, the listing has vi and en text and screenshots, a support email, and the privacy policy URL from Story 5.4

**Given** the Data safety form
**When** it is completed
**Then** it declares the survey vote (analytics) and the optional consented comment (user content) as collected, not linked to identity, not shared, and nothing else collected (NFR12)

**Given** the production build
**When** it is released
**Then** it goes internal → closed → production, and the closed-track build passes a smoke test of setup, logging, backfill, transfer, overview and vote
**And** the smoke test is the Maestro `smoke` flow, which also checks that Home figures update after every write (TEA P1-018)
**And** the Data safety answers are checked against the P0-016 network capture (TEA P1-021)

### Story 6.3: Publish on the App Store

As an iPhone user,
I want to find and install Trabit on the App Store,
So that I can start tracking my money.

**Acceptance Criteria:**

**Given** App Store Connect
**When** the listing is created
**Then** the name "Trabit" is confirmed available, the listing has vi and en text and screenshots, a support URL/email, and the privacy policy URL from Story 5.4

**Given** the App Privacy labels
**When** they are completed
**Then** they declare "Other Data" (survey vote, analytics) and "Other User Content" (consented comment), not linked to the user, not used for tracking, and nothing else collected (NFR12)

**Given** the production build
**When** it is submitted
**Then** it goes through TestFlight to App Store review, and the TestFlight build passes the same smoke test as Story 6.2
**And** the App Privacy answers are checked against the P0-016 network capture (TEA P1-021)
