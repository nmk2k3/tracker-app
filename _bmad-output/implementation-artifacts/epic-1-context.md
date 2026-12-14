# Epic 1 Context: Fast entry in ≤ 3 taps

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Take Trabit (an offline-first Android/iOS finance tracker on a generic tracker core) from an empty repo to an app the founder uses daily. A new user picks language and currency, optionally sets a cash opening balance, and logs income or expenses in three taps with a sticky date. Home shows Money left, Spent this month and recent entries grouped by day, with edit, delete and undo. The epic also lays the foundation every later epic builds on: stack, module boundaries, CI gates, local DB with safe migrations, theme, i18n and money/date formatting. Stories 1.1 to 1.6 are done; the next story is 1.7 (Home figures and recent feed).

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

- Only the amount is required. From Home, with the category and date already right, saving takes 3 taps (add, category, save); amount keystrokes don't count.
- Home shows Money left (sum of wallet balances) and Spent this month (this month's expense entries; transfers never count). Both are computed live and update after any save without a restart.
- Setup with an opening balance and no entries: Money left equals that balance and Spent this month is 0.
- Home is interactive in < 1 s on a low-end Android release build: median of 5 cold starts, ~1,000 entries, the reference device named in the release checklist, and the procedure documented. No network or chart code on the cold path.
- Offline-first, no account. No ads, analytics, telemetry or crash SDKs. No app lock. OS backup is disabled.
- Daily loggers are first-class; don't over-fit to batch logging. Input is by tapping only.
- Coverage: ≥ 90 % on `src/core/domain` and `src/trackers/finance/domain`, ≥ 80 % overall. ACs tagged `TEA <id>` trace to the test design. The figure functions need table-driven tests over mixed rows (opening balances, income, expense, transfers in and out, tombstoned rows, archived wallets) checked against hand-computed values.

## Technical Decisions

- **Derived figures, never stored.** No balance column exists. All finance `domain/` functions compute from live rows:
  - Wallet balance = `opening_balance` + income − expense + transfers in − transfers out, counting only rows dated on or after `start_date`.
  - Money left = sum of all non-deleted wallets' balances. It is the same domain function as the Wallets total.
  - Spent this month = sum of `expense` entries whose `occurred_on` falls in the current local month.
  - Day total = sum of `expense` entries on that `occurred_on`, over every entry of the day. Income and transfers are excluded.
  - Logged day = a day with at least one entry or transfer.
- **Start date.** `start_date` is inclusive. `opening_balance` is the wallet's balance at the start of `start_date`, so rows dated earlier are already inside it. Such rows are accepted and count toward spending figures (Spent this month, Day total, Logged day) but never toward the balance. No command rejects a past date for being before a wallet's start date. Moving `start_date` only changes which rows the balance counts.
- **Archived wallets.** An archived wallet's balance stays 0. Any change touching one is rejected with `finance.walletArchived`.
- **Transfers.** A transfer is a `fin_transfer` row and never a core `entry`. Income, expense and spending figures come from `entry` only.
- **Feed contract.** `finance/app` exports one `FeedRow` union (`{type:'entry', …} | {type:'transfer', …}`, with the transfer variant from the start) and one `groupByDay(rows)`. Home, Day detail, Category entries and Wallet detail all reuse them. The Home window is the last 7 logged days, bounded by days and never by row count. Day totals cover the whole day, never a partial page. Tests cover `groupByDay` and day totals with transfer fixtures, which never count toward totals.
- **Home data.** It comes from a single `useHomeData()` hook built with the drizzle query builder (no raw `sql`), so live-query tracking covers `entry`, `fin_entry`, `fin_transfer` and `fin_wallet`. "Current month" queries subscribe to `calendar.onDayChange`.
- **Shell composition.** Home is composed in its `app/` route from module `ui/` widgets. Modules never import each other.
- **Money and dates.** Money is INTEGER minor units, and the sign comes only from `entry.kind`, applied in finance `domain/`. Format only via `platform/format`: `formatMoney(minor, {variant: full|compact|spoken, sign: none|income|expense|transfer})` and `formatDate`. The minus sign is U+2212. Compact amounts appear only on chart labels and calendar cells. Month bucketing and "today" go only through `core/domain/calendar`; weeks start Monday.
- **Sticky date.** It lives in one zustand store, `finance/ui/sticky-date`, and is never persisted. It is read by the entry sheet, the transfer sheet and the Home day switcher. Writers are the date chips and inline picker in create mode, a day-switcher step, swipe or pick, a day-cell tap, Day detail "+", "Về hôm nay" and the reset. It resets on cold start and on `onDayChange`. Edit mode (1.8) copies the row's date into its own draft and never touches the store.
- **Deletes and edits.** Deletes are tombstones; repositories exclude deleted rows. Undo (1.8) is `restoreEntry(id)` on the same id, re-validated like an edit. Edits re-derive `kind` and `subject_key` from the category.
- **Categories.** Seeded fallbacks are `other` (expense) and `other_income` (income), both "Khác". A seeded row's label comes from i18n `finance.category.<key>` (wallets from `finance.wallet.<key>`) unless the user renamed it.

## UX & Interaction Patterns

- **Home layout.** The canvas is paper (`surface-base`) with the dot grid, which never sits behind numbers inside cards or sheets. Top half: the headline figures. Bottom half (thumb zone): the add button.
- **Header.** The title is on the left, the day switcher is centred, and the reserved slot for the round "↺" button is on the right. A gear opens Settings (1.10).
- **Headline figures.** "Còn lại" and "Đã chi tháng này" sit side by side on paper, with no card behind them. Each has a label (`label`, ink-secondary) above an `amount-display` figure (Inter 34/600, tabular, ink-primary). A figure shrinks to fit one line, and digits are never truncated or ellipsized. Taps are inert for now: "Còn lại" opens Wallets in Epic 3 and "Đã chi tháng này" opens Overview in Epic 4.
- **Day-group-header.** Date in `label` on the left, day total (expense only) right-aligned in `meta`, on a `surface-base` background. It is not interactive.
- **Entry-row (56px).** It shows the category icon (24px, ink-secondary), then the label in `body` (the note if present, else the category name), with the wallet name under it in `meta`. The amount is right-aligned in `amount` (tabular): income in `income` colour with `+`, expense in `expense` colour with `−`. A transfer shows in `transfer` (neutral) colour with `→` between the wallet names. Rows have a hairline divider and read like ruled notebook lines. Tap and swipe-left delete arrive in 1.8.
- **Add button.** A 56px accent circle with the plus in on-accent, bottom-right above the tab bar, with one soft shadow in light mode. It opens the entry sheet on the sticky date with the default wallet and the numpad focused.
- **Day switcher.** It replaces the old "Đang ghi cho …" date banner and is always on Home, sitting on the page with no fill or outline:
  - Layout: a compact 40px row reading "‹ · day · ›". Today reads "Hôm nay" in 600 weight with the date in ink-secondary. Days further back show a weekday, plus the year when it differs.
  - The day slot is as wide as the longest label the year can show, so the carets never move, and each caret has a 48dp target.
  - Use: swipe sideways or tap the arrows to step a day (never past today), or tap the day for a form-sheet month picker.
  - Away from today, the 40px round "↺" button (accent, spoken "Về hôm nay") appears in its always-reserved slot.
  - Open item for 1.7: once Home scrolls, check that a vertical drag starting on the switcher still scrolls. If it doesn't, claim only horizontal moves.
- **Empty state.** With no entries ever, the figures show 0 and the list area shows one centred line in `body`/ink-secondary with one accent text button: "Ghi khoản đầu tiên", which opens the entry sheet. No illustration.
- **Display rules.** A negative wallet balance shows with `−` and no alert. Offline is the normal state, with no banners. Income and expense are never shown by colour alone; the sign and category label carry them too. Accent is reserved for primary actions, never for data.
- **Accessibility.** Amounts are read through the `spoken` format (for example "chi 35.000 đồng"). Under font scaling, rows grow in height rather than truncate. Focus order follows visual order. The re-tapped Home tab scrolls to top.
- **Copy.** Friendly and plain, sentence case, no guilt and no emoji. Every string is a key in both vi and en.

## Cross-Story Dependencies

- 1.7 builds on 1.4 (`fin_wallet`, the `cash` wallet with its opening balance and start date), 1.5 (`fin_entry`, `fin_category`, `logEntry`, the add button and the empty state) and 1.6 (the calendar `onDayChange` and the day switcher already in the Home header).
- 1.8 adds tap-to-edit and swipe-to-delete with undo on the 1.7 entry-rows. Edit mode bypasses the sticky store.
- 1.9's inline category creation was pulled forward into 1.5 (the "Mới" chip at the end of the "Thêm" panel). Check what 1.9 still adds.
- 1.10 adds Settings behind the Home gear.
- Later epics reuse `FeedRow`/`groupByDay`: Day detail (Epic 2), Wallet detail and transfer rows (Epic 3), and Category entries (Epic 4). Epics 3 and 4 wire the headline-figure links. Epic 5 adds the survey card on Home.
