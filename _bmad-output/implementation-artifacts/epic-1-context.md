# Epic 1 Context: Fast entry in ≤ 3 taps

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Stand up Trabit (an offline-first Android/iOS finance tracker built on a generic tracker core) from an empty repo, so that a new user can pick language and currency, optionally set a cash opening balance, and log income and expenses in three taps with a sticky date. Home shows Money left, Money spent this month and recent entries grouped by day, with edit, delete and undo. This epic also lays down the foundation every later epic depends on: the stack, module boundaries, CI quality gates, the local database with safe migrations, the theme, i18n and money/date formatting. At the end of it the founder can use the app daily.

## Stories

- Story 1.1: Project starter and CI quality gates
- Story 1.2: Local database and generic tracker core
- Story 1.3: Visual foundation, language and formatting
- Story 1.4: First launch setup
- Story 1.5: Log an expense or income from Home
- Story 1.6: Date chips and sticky date
- Story 1.7: Home figures and recent feed
- Story 1.8: Edit, delete and undo entries
- Story 1.9: Create a category from the entry sheet
- Story 1.10: Basic settings

## Requirements & Constraints

- Only the amount is required; income vs expense comes from the category. From Home, with category and date already right, save takes exactly 3 taps (add, category, save); amount keystrokes don't count.
- Date chips (Today / Yesterday / Day before / calendar); a chosen date stays selected across consecutive entries (5 entries on one past date = 1 date selection). Future dates are rejected.
- Default categories: Ăn uống, Đi lại, Mua sắm, Hóa đơn, Giải trí (expense), Lương / Thu nhập (income), plus fallback `other` "Khác" (expense). A missing category files under "Khác". A category's kind is fixed at creation; users can add categories inline.
- Home: Money left = sum of wallet balances; Spent this month = this month's expense entries (transfers never count).
- One app-wide currency chosen at first launch (default VND), locked once any wallet exists. UI in Vietnamese and English.
- Offline-first, no account, no network on any v1 path except the later survey. No ads, no analytics/telemetry/crash SDKs, no bank sync, no app lock, no DB encryption, OS backup disabled.
- Home interactive in < 1 s on a low-end Android release build (median of 5 cold starts, ~1,000 entries, reference device named in the release checklist).
- Daily loggers are first-class; don't over-fit to batch logging. Tap input only.
- Quality gates: coverage ≥ 90 % on `src/core/domain` and `src/trackers/finance/domain`, ≥ 80 % overall. ACs tagged `TEA <id>` trace to the test design.

## Technical Decisions

- **Stack:** Expo SDK 58.1.0 managed workflow + EAS Build/Submit, expo-router, RN 0.88.1, React 19.3.0, TS ~6.0.3. No committed `ios/`/`android/`; native changes only via config plugins. Install native modules with `npx expo install`. Pin versions to the architecture Stack table. `eas.json` has development/preview/production profiles.
- **Structure and boundaries:** `app/` (thin routes; Home and Settings composed here from module `ui/` widgets), `src/core/{domain,app,infra}`, `src/trackers/finance/{domain,app,infra,ui}`, `src/survey/{domain,app,ui}`, `src/platform/{db,net,i18n,format}`, `src/ui`, `locales/{vi,en}.json`, `drizzle/`, `deps-allowlist.json`. Layer rules: `domain` is pure TS (no React/RN/Expo/drizzle); `app` holds commands and queries; `infra` holds drizzle tables and repositories; `ui` imports only its own `app`, `src/ui`, `platform/{i18n,format}`. Modules never import each other; core never imports a module. Enforced by ESLint (`import/no-restricted-paths`, ban on `fetch`/XHR outside survey/`platform/net`, ban on the `phosphor-react-native` package root, so icons are imported per file).
- **CI:** type-check, lint, jest-expo, deps allowlist (no `expo-updates`, analytics, crash SDKs, `expo-local-authentication`, `expo-screen-capture`), vi/en key parity, `drizzle-kit check`, migration upgrade test from every released schema fixture. Each gate is proven against committed known-bad fixtures.
- **Data:** expo-sqlite `openDatabaseSync(name, {enableChangeListener: true})` + drizzle. Core tables `tracker`, `entry` (`occurred_on`, `value` INTEGER, nullable `kind`, nullable `subject_key` = category id for finance, note, `deleted_at`), `setting`. Finance tables `fin_wallet`, `fin_category`, `fin_entry` (entry_id, wallet_id, `category_id` NOT NULL), `fin_transfer`. Each table is written only by its owning module's `infra`; finance `infra` may read the core schema but calls core operations with `tx`. Schemas live in `src/**/infra/schema.ts`. Migrations are additive only and carry no data.
- **Migrations at startup:** `useMigrations` before any route renders; copy DB to `trabit.db.bak` before a pending migration; on failure, a blocking error screen with retry.
- **Testability:** `platform/db` must run under a Node SQLite driver with the real migrations and a fresh in-memory DB per test, so commands are integration-tested in jest. The clock (now and time zone) is injectable, and `onDayChange` can be fired from tests. Maestro E2E uses stable `testID`s (`home.add`, `entry.numpad.<key>`, `entry.category.<key>`, `entry.save`). Tests are colocated `*.test.ts`.
- **Ids and timestamps:** UUIDv7 text PKs (`uuid` v7); `react-native-get-random-values` is the first import of the app entry. `created_at`/`updated_at` on every row; instants are UTC ISO.
- **Writes:** every persistent write is an `app/` command returning `{ok:true, value} | {ok:false, code}` (code = namespaced i18n key; expected failures never throw). Only commands open a transaction (`runInTransaction`, one per command); repositories take `tx`. UI reads via drizzle `useLiveQuery` hooks. Ephemeral state lives in zustand. Persistent settings go only through the core settings port, with keys declared in `core/domain/settings-keys.ts` (`core.language|theme|currency|setupDoneAt|installedOn`, `finance.lastWalletId`, …). No AsyncStorage/MMKV.
- **Money:** INTEGER minor units. Entry value > 0; opening balance ≥ 0. Sign comes only from `entry.kind` and is applied in finance `domain`. One numpad reducer in `platform/format` with canonical buffer `{int, frac}`; `parseMoney(buffer, exponent)` never parses display strings. Commands enforce `MAX_AMOUNT_MINOR` (12 significant digits) and `NOTE_MAX_CHARS` (100).
- **Derived figures:** no stored balances. Wallet balance = opening + income − expense + transfers in − transfers out. Money left sums non-deleted wallets (same function as the Wallets total). Day total = expense only, over the whole day. Commands reject entries before the wallet `start_date` (inclusive) and changes touching an archived wallet (`finance.walletArchived`).
- **Dates:** `occurred_on` is local `YYYY-MM-DD`; `core/domain/calendar.today()` is the only source of today (never `toISOString()`). Weeks start Monday. The sticky date lives only in `finance/ui/sticky-date`, is written on selection (not save) by its listed writers, resets on cold start and `calendar.onDayChange`, and edit mode never reads or writes it.
- **Categories:** stable `key` + i18n label `finance.category.<key>` unless renamed. `logEntry` (not the UI) resolves a missing category to `other`; `other` can't be archived, deleted or change kind. Edit treats a missing `categoryId` as unchanged and re-derives `kind`/`subject_key`. Names are unique per kind, case-insensitive, across both locales. Inline "+ Mới" commits `createCategory` immediately.
- **Seeding and setup:** finance finds its tracker by `module_key = 'finance'` (`primitive = 'amount'`, `privacy = 'private'`, `privacy_locked = true`; core rejects privacy changes on locked trackers). Idempotent `ensureSeeded(tx)` after migrations upserts the tracker and default categories, never wallets. `completeSetup` writes language, currency, the `cash` wallet, `core.installedOn` and `core.setupDoneAt` in one transaction; setup shows iff `core.setupDoneAt` is absent. A tracker of another primitive must be definable without touching finance tables.
- **Feed:** `finance/app` exports one `FeedRow` union (`entry | transfer`, with the transfer variant from the start) and `groupByDay`. The Home feed covers the last 7 logged days (bounded by days, not rows). Home data comes from one `useHomeData()` query-builder hook (no raw `sql`) and updates live.
- **Delete/undo:** tombstones (`deleted_at`), with immediate delete. `restoreEntry(id)` clears it on the same id and re-validates like an edit. Repositories exclude deleted rows.
- **i18n and format:** i18next with module-namespaced keys. `formatMoney(minor, {variant: full|compact|spoken, sign})` and `formatDate` only via `platform/format`. Compact output comes from an explicit per-locale table (`35k`, `1,2tr`); the minus sign is U+2212. vi if the device locale starts with `vi`, else en.
- **Cold start and privacy:** no network or chart code on the cold path. Inter 400/500/600 embedded via the `expo-font` config plugin (object form on Android). `android.allowBackup: false`; iOS SQLite dir excluded from backup before the DB opens. No `console` in production.

## UX & Interaction Patterns

- Theme tokens from DESIGN.md: light and dark color sets (System/Light/Dark override persisted as `core.theme`), Inter typography roles with tabular figures on amounts, honoring OS font scaling, no all-caps, 4px spacing scale, 48dp minimum tap target, radius tokens as the only layout constants. Dot-grid paper background on primary canvases, never behind numbers in cards or sheets.
- Platform-native tab bar (Home tab "Trang chủ" in this epic). Portrait only, edge-to-edge with safe areas. Android back closes the top sheet, then pops. Sheets stack one level deep (the inline picker and category editor expand inside the entry sheet).
- Home: headline figures "Còn lại" / "Đã chi tháng này" shrink to fit one line and never truncate digits. Their tap targets are inert until Epics 3/4. Feed of entry-rows (56px: icon, note-or-category label, wallet meta, signed amount) under day-group-headers with day totals. Add-button (56px accent circle) bottom-right. A gear in the header opens Settings. Empty state "Ghi khoản đầu tiên". A date-banner "Đang ghi cho <date> · Về hôm nay" shows while the sticky date isn't today.
- Entry sheet: amount (focus starts here), date-chip row (Hôm nay · Hôm qua · Hôm kia · Lịch, inline picker with future days disabled), wallet-selector (hidden with one active wallet), category-chip grid ordered by usage (expense, then income; income shows "+"; last chip "+ Mới"), optional note, 3×4 numpad (`000` key for zero-decimal currencies, decimal separator otherwise; backspace, long-press clear), Lưu disabled until amount > 0. Save closes the sheet with an "Đã lưu" toast and a light haptic. On phones ≤ 360dp the chip grid scrolls horizontally in two rows. Edit mode adds Delete. Swipe-down with unsaved input asks "Bỏ khoản này?". A failed write keeps input and shows "Chưa lưu được. Thử lại."
- Swipe left on a row deletes it, with a 2s "Hoàn tác" toast announced to screen readers.
- First launch: step 1 language + currency (preselected from the device), step 2 "Ví tiền mặt có bao nhiêu?" (numpad + start date) with "Xong" / "Bỏ qua". No tutorial. Step 1 uses language tiles (radio role, accent ring + check badge when selected) and currency chips with flags, then a "Tiếp" pill-button docked bottom right; step 2 centres the amount on a ruled line, uses the `bare` numpad, and a round-button check for "Xong" (allowed at 0; Skip saves 0; Android Back returns to step 1).
- Illustration and decorative motion exist only on first-launch setup, never on a screen that shows money. Each language tile carries a pen-sketch landmark (one ink weight, open hand-drawn paths, one loose amber wash at low opacity); sketches are data keyed by landmark id, every language must name one (a missing sketch fails typecheck), and they are hidden from assistive tech. Everywhere else (including empty states): no illustration, ads, badges or gradients.
- Currency flags: small round SVG discs (never emoji) with a theme-following hairline ring; flag colours are the flags' own and don't change in dark mode; each currency entry names its flag; decorative only.
- Motion is feedback, never decoration, and is skipped under Reduce Motion / Remove animations (nothing animates until the OS answers). The only setup moves are a one-shot sketch draw-in on a single shared timeline (≤ 800 ms, not replayed on language switch or return to step 1, finishes if interrupted) and a check-badge spring when a tile is picked. Elsewhere, Reduce Motion disables sheet slide.
- Numpad has two appearances: `keys` (sunken keys with gaps, entry and transfer sheets) and `bare` (digits only, setup). Shadows only on the entry sheet, add button and round-button, in light mode only.
- Settings rows in this epic: language, theme, currency (read-only), about.
- Accessibility: role and state labels; amounts read via the `spoken` format; 2px focus ring; focus order follows visual order; color is never the only income/expense signal. Accent is reserved for the primary action, never data; income/expense colors only on amounts and chart marks.
- Copy: friendly, no guilt, no AI persona, sentence case, no emoji. A review checklist for new strings lives beside `locales/`.

## Cross-Story Dependencies

- 1.1 comes first. 1.2 (DB, settings port, transactions, Node test driver) and 1.3 (theme, i18n, `platform/format`, tab shell) underpin everything after.
- 1.4 creates `fin_wallet` and `completeSetup`. 1.5 adds `fin_category`/`fin_entry`, seeding, the numpad reducer and `logEntry`. 1.6 needs the injectable calendar clock (required before 1.6). 1.7–1.9 build on 1.5's sheet and commands.
- Built here for later epics: `FeedRow`/`groupByDay` (reused by Day detail, Category entries and Wallet detail), the sticky-date store (the Epic 2 calendar and Epic 3 transfer sheet), and the shared numpad (wallet form, transfers).
- Epics 3 and 4 add the Wallets and Overview links from the Home headline figures. Epic 5 adds survey/data/privacy Settings rows. Migration fixtures per release come with Epic 6.
