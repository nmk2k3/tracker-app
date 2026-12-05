---
name: Trabit
description: Fast, forgiving personal finance notebook for mobile. Clean bullet-journal layout, readable type, honest numbers. Light and dark.
status: final
updated: 2026-11-30
sources:
  - ../../briefs/brief-tracker-app-2026-11-29/brief.md
  - ../../briefs/brief-tracker-app-2026-11-29/addendum.md
  - ../../../specs/spec-tracker-app/SPEC.md
  - ../../../brainstorming/brainstorm-tracker-app-extensible-2026-11-29/brainstorm-intent.md
colors:
  # Light (paper)
  surface-base: '#FBF8F1'
  surface-raised: '#FFFFFF'
  surface-sunken: '#F3EEE3'
  ink-primary: '#1F1D1A'
  ink-secondary: '#5F584D'
  ink-disabled: '#A8A091'
  border-hairline: '#E6E0D4'
  dot-grid: '#D6CEBE'
  accent: '#2F5D8A'
  on-accent: '#FFFFFF'
  income: '#2E7451'
  expense: '#A8402F'
  transfer: '#5F584D'
  empty-day: '#B7791F'
  empty-day-fill: '#FBEFD9'
  focus-ring: '#2F5D8A'
  danger: '#A8402F'
  # Dark (ink)
  surface-base-dark: '#1A1917'
  surface-raised-dark: '#24221F'
  surface-sunken-dark: '#141311'
  ink-primary-dark: '#EFEAE0'
  ink-secondary-dark: '#A59E92'
  ink-disabled-dark: '#5E5950'
  border-hairline-dark: '#34312C'
  dot-grid-dark: '#3A3631'
  accent-dark: '#8DB4DB'
  on-accent-dark: '#10202F'
  income-dark: '#74C69D'
  expense-dark: '#EE9585'
  transfer-dark: '#A59E92'
  empty-day-dark: '#E0AE5C'
  empty-day-fill-dark: '#3A2E1A'
  focus-ring-dark: '#8DB4DB'
  danger-dark: '#EE9585'
typography:
  amount-display:
    fontFamily: 'Inter'
    fontSize: 34px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: -0.5px
    note: 'Tabular figures (font-feature-settings: tnum). Home headline numbers, entry-sheet amount.'
  title:
    fontFamily: 'Inter'
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
  body:
    fontFamily: 'Inter'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  amount:
    fontFamily: 'Inter'
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    note: 'Tabular figures. Amounts in rows, wallet cards, ranking.'
  label:
    fontFamily: 'Inter'
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  meta:
    fontFamily: 'Inter'
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  numpad:
    fontFamily: 'Inter'
    fontSize: 24px
    fontWeight: 500
    lineHeight: 32px
rounded:
  sm: 6px
  md: 12px
  lg: 20px
  full: 9999px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 24px
  '6': 32px
  '7': 48px
  margin-mobile: 16px
  dot-grid-pitch: 16px
  tap-min: 48px
components:
  headline-figure:
    typography: '{typography.amount-display}'
    labelTypography: '{typography.label}'
    labelColor: '{colors.ink-secondary}'
  entry-row:
    height: 56px
    typography: '{typography.body}'
    amountTypography: '{typography.amount}'
    divider: '{colors.border-hairline}'
  category-chip:
    height: 40px
    rounded: '{rounded.full}'
    background: '{colors.surface-raised}'
    border: '{colors.border-hairline}'
    selectedBackground: '{colors.accent}'
    selectedText: '{colors.on-accent}'
  date-chip:
    height: 32px
    rounded: '{rounded.full}'
    typography: '{typography.label}'
    selectedBackground: '{colors.ink-primary}'
    selectedText: '{colors.surface-base}'
  numpad-key:
    height: 56px
    typography: '{typography.numpad}'
    background: '{colors.surface-sunken}'
    rounded: '{rounded.md}'
  add-button:
    size: 56px
    rounded: '{rounded.full}'
    background: '{colors.accent}'
    icon: '{colors.on-accent}'
  save-button:
    height: 48px
    rounded: '{rounded.md}'
    background: '{colors.accent}'
    text: '{colors.on-accent}'
  entry-sheet:
    background: '{colors.surface-raised}'
    rounded: '{rounded.lg}'
  day-cell:
    size: 44px
    rounded: '{rounded.sm}'
    emptyMarker: '{colors.empty-day}'
    emptyFill: '{colors.empty-day-fill}'
    todayRing: '{colors.ink-primary}'
  wallet-card:
    background: '{colors.surface-raised}'
    rounded: '{rounded.md}'
    padding: '{spacing.4}'
  ranking-row:
    typography: '{typography.body}'
    amountTypography: '{typography.amount}'
    barHeight: 8px
    barRounded: '{rounded.full}'
    barFill: '{colors.expense}'
    barTrack: '{colors.surface-sunken}'
  day-group-header:
    typography: '{typography.label}'
    totalTypography: '{typography.meta}'
    background: '{colors.surface-base}'
  transfer-sheet:
    background: '{colors.surface-raised}'
    rounded: '{rounded.lg}'
    amountColor: '{colors.transfer}'
  date-banner:
    background: '{colors.empty-day-fill}'
    typography: '{typography.label}'
    actionColor: '{colors.accent}'
  wallet-selector:
    typography: '{typography.label}'
  month-switcher:
    typography: '{typography.title}'
  view-toggle:
    rounded: '{rounded.md}'
    typography: '{typography.label}'
    selectedBackground: '{colors.ink-primary}'
    selectedText: '{colors.surface-base}'
  trend-chart:
    fill: '{colors.expense}'
    axisTypography: '{typography.meta}'
  date-picker-inline:
    background: '{colors.surface-raised}'
    selectedBackground: '{colors.ink-primary}'
    selectedText: '{colors.surface-base}'
  note-field:
    typography: '{typography.body}'
    border: '{colors.border-hairline}'
    rounded: '{rounded.md}'
  wallet-form:
    background: '{colors.surface-raised}'
    rounded: '{rounded.lg}'
  category-editor:
    background: '{colors.surface-raised}'
    rounded: '{rounded.lg}'
  setup-step:
    background: '{colors.surface-base}'
  settings-row:
    height: 56px
    typography: '{typography.body}'
    divider: '{colors.border-hairline}'
  vote-form:
    background: '{colors.surface-raised}'
    rounded: '{rounded.md}'
  empty-state:
    typography: '{typography.body}'
    color: '{colors.ink-secondary}'
    actionColor: '{colors.accent}'
  toast:
    background: '{colors.ink-primary}'
    text: '{colors.surface-base}'
    rounded: '{rounded.md}'
  in-out-bars:
    incomeFill: '{colors.income}'
    expenseFill: '{colors.expense}'
  tab-bar:
    background: '{colors.surface-base}'
    divider: '{colors.border-hairline}'
    activeIcon: '{colors.ink-primary}'
    inactiveIcon: '{colors.ink-secondary}'
  survey-card:
    background: '{colors.surface-raised}'
    rounded: '{rounded.md}'
    border: '{colors.border-hairline}'
---

> Fast-path spine. Choices not stated in the sources carry `[ASSUMPTION]`; they are proposals for the founder to confirm or replace, not decisions.

## Brand & Style

Trabit is a notebook for money, not a dashboard. The bullet-journal identity the founder loves (dot grid, collections, a month grid you fill in) is carried by **layout**: generous margins, a faint dot grid on primary canvases, entries ruled like lines on a page, signifier-like markers on the calendar. It is never carried by handwriting fonts. Type is clean and fully legible, including Vietnamese diacritics.

The posture is calm, honest, and quick. Big numbers first, details on tap (borrowed from banking apps). No ads, no badges, no decorative illustration competing with the figures. The app should feel like it opens to a fresh page: the user is never behind; there is just a page with some blank days.

Light mode is warm paper; dark mode is deep ink on the same structure. Both are first-class and follow the system setting by default.

Icons come from one outline family, **Phosphor (regular weight)** `[ASSUMPTION]`, drawn in ink colors: category, wallet-type, tab-bar, and settings icons alike. No filled or multicolor icons.

## Colors

The palette is paper, ink, and three working colors. All hex values are `[ASSUMPTION]`; `surface-base` is taken from the brainstorm keepsake's paper tone (`#FBF8F1`).

**Dark mode mapping:** every `{colors.X}` named in this file resolves to `{colors.X-dark}` in dark mode. Exception: toast (see Components → toast).

- **Paper (`{colors.surface-base}` / `{colors.surface-base-dark}`)**: the canvas on Home, Calendar, Overview, and Wallets. Carries the dot grid.
- **Raised (`{colors.surface-raised}`)**: sheets, cards, and wallet cards. Separated from paper by tone, not shadow.
- **Sunken (`{colors.surface-sunken}`)**: numpad keys, bar tracks, inactive fills.
- **Ink (`{colors.ink-primary}`, `{colors.ink-secondary}`)**: all text and icons. Secondary ink for labels, dates, and meta.
- **Dot grid (`{colors.dot-grid}`)**: 1px dots at `{spacing.dot-grid-pitch}`. Decorative only; never sits behind numbers inside cards or sheets.
- **Accent, ink blue (`{colors.accent}`)**: the primary action only (the add button, Save, selected category chip, focus ring, links). Never used for data.
- **Income (`{colors.income}`) and Expense (`{colors.expense}`)**: used only on amounts and chart marks. Amounts also carry a sign (`+` / `−`), so color is never the only signal.
- **Transfer (`{colors.transfer}`)**: neutral ink; transfers are neither income nor spending and must not look like either.
- **Empty day (`{colors.empty-day}` on `{colors.empty-day-fill}`)**: amber marker for days with no entries in the calendar grid. Inviting, not alarming: this is not an error color.
- **Danger (`{colors.danger}`)**: destructive actions only (the Delete button in entry-sheet / transfer-sheet edit mode, and deleting a wallet or category that has no entries). Shares the expense hue; the context (a confirm dialog) disambiguates.

Contrast targets (WCAG AA): `ink-primary`, `ink-secondary`, `income`, `expense`, `accent` on `surface-base` and `surface-raised` ≥ 4.5:1 in both modes; `empty-day` marker ≥ 3:1 against `empty-day-fill` (non-text). Measured on the drafted values: light text pairs 5.3–16.8:1, dark text pairs 6.0–14.7:1, `on-accent` on `accent` 6.9:1 (light) / 7.6:1 (dark), empty-day marker 3.2:1 (light) / 6.6:1 (dark). Re-check if any hex changes.

**Focus:** every interactive component shows a 2px `{colors.focus-ring}` outline at 2px offset when focused by keyboard, switch access, or screen reader.

## Typography

One family: **Inter** (user decision 2026-11-30), weights 400/500/600, chosen because it covers Vietnamese diacritics and has tabular figures (`tnum`). Be Vietnam Pro was rejected because it has no tabular figures. Any replacement must meet the same two bars.

- `{typography.amount-display}`: Home headline figures and the amount on the entry sheet. Tabular figures.
- `{typography.title}`: screen titles and month headers.
- `{typography.body}`: entry labels, list content.
- `{typography.amount}`: every amount in a row, card, or ranking. Tabular figures, right-aligned, so columns of numbers line up like a ledger.
- `{typography.label}`: chips, buttons, field labels.
- `{typography.meta}`: dates, wallet names under entries, chart axes.
- `{typography.numpad}`: numpad keys.

Sizes scale with the OS font-size setting. No all-caps labels (they break Vietnamese diacritic readability). No handwriting or script faces anywhere.

**Amount formatting** `[ASSUMPTION]`: amounts use the UI locale's grouping and the currency's own minor units. VND and other zero-decimal currencies show no decimals (`1.250.000 ₫` in vi, `₫1,250,000` in en); currencies with minor units always show them (`$12.50`). The compact form (`35k`, `1,2tr`, `$1.2k`) appears only on chart labels and calendar cells, where space is tight.

## Layout & Spacing

4px base scale: `{spacing.1}` 4 · `{spacing.2}` 8 · `{spacing.3}` 12 · `{spacing.4}` 16 · `{spacing.5}` 24 · `{spacing.6}` 32 · `{spacing.7}` 48. Side margin `{spacing.margin-mobile}`. Single column always. Exception: the Calendar grid uses 8px side margins so seven 48dp hit areas fit on a 360dp phone.

The dot grid pitch equals `{spacing.4}`; headline blocks and section headers snap to it so the page feels ruled. Entry rows are the "lines" of the notebook: fixed height, hairline divider, label left, amount right.

Thumb zone: the add button, numpad, category chips, and Save live in the bottom half of the screen. Headline figures sit in the top half.

## Elevation & Depth

Flat. Depth comes from tone (`surface-base` → `surface-raised`). The only shadowed surfaces are the entry sheet and the add button, each with one soft shadow (`0 2px 12px rgba(31,29,26,0.12)` light; none in dark, where tone alone separates surfaces). Hierarchy is built with type size and spacing, never with stacked shadows.

## Shapes

- `{rounded.sm}` (6px): calendar day cells, small tags.
- `{rounded.md}` (12px): cards, numpad keys, buttons.
- `{rounded.lg}` (20px): top corners of bottom sheets.
- `{rounded.full}`: chips and the add button only.

Soft-cornered paper, not bubbly. No other pill shapes.

## Components

Visual references: [`mockups/key-home.html`](mockups/key-home.html) (Home, light + dark), [`mockups/key-entry-sheet.html`](mockups/key-entry-sheet.html) (entry-sheet with sticky past date), [`mockups/key-calendar.html`](mockups/key-calendar.html) (week and month grids), [`mockups/key-overview.html`](mockups/key-overview.html) (in-out-bars, ranking-row, trend-chart), [`mockups/key-wallets.html`](mockups/key-wallets.html) (wallet-cards, transfer-sheet), [`mockups/key-first-launch.html`](mockups/key-first-launch.html) (setup-step). **This spine wins on any conflict with a mockup.**

| Component | Visual spec |
|---|---|
| **headline-figure** | Label in `{typography.label}` / `{colors.ink-secondary}` ("Còn lại", "Đã chi tháng này"), figure below in `{typography.amount-display}` / `{colors.ink-primary}`. Two side by side on Home, on paper with the dot grid. No card behind them. |
| **entry-row** | 56px. Category icon (24px, `{colors.ink-secondary}`) · label in `{typography.body}` (category name, or note if present) · `{typography.meta}` wallet name under it · amount right-aligned in `{typography.amount}`, `{colors.income}` with `+` or `{colors.expense}` with `−`; transfers in `{colors.transfer}` with `→` between wallet names. Hairline divider. |
| **day-group-header** | Date in `{typography.label}`, day total (expense only) right-aligned in `{typography.meta}`. Sits between entry-row groups. |
| **add-button** | 56px circle, `{colors.accent}`, plus glyph in `{colors.on-accent}`. Bottom-right, above the tab bar `[ASSUMPTION]`. |
| **date-banner** | Slim full-width strip under the Home header, `{colors.empty-day-fill}` with `{typography.label}` ink text and a `{colors.accent}` text-button "Về hôm nay". |
| **survey-card** | Home teaser card, `{colors.surface-raised}` with hairline border: one-line question in `{typography.body}`, accent text-button "Bình chọn", close `×` in `{colors.ink-secondary}`. |
| **empty-state** | Centered on paper: one line in `{typography.body}` / `{colors.ink-secondary}`, one text-button in `{colors.accent}`. No illustration `[ASSUMPTION]`. |
| **entry-sheet** | Bottom sheet, `{colors.surface-raised}`, `{rounded.lg}` top corners. Top to bottom: amount in `{typography.amount-display}` · date-chip row · wallet selector · category-chip grid · optional note field · numpad-key grid · save-button. |
| **transfer-sheet** | Same shell as entry-sheet. Amount in `{typography.amount-display}` / `{colors.transfer}`; From and To wallet rows joined by a `→` glyph; date-chip row; numpad-key grid; save-button. No category grid. |
| **date-chip** | Pill, `{typography.label}`. Unselected: hairline border, ink text. Selected: `{colors.ink-primary}` fill, `{colors.surface-base}` text. When a past date is picked from the calendar, the chip shows that date as its label. |
| **date-picker-inline** | Month grid that expands inside the entry-sheet under the date-chip row; same 7-column layout as day-cell but with 36px cells and no amounts. Selected day in ink fill; future days `{colors.ink-disabled}`. |
| **wallet-selector** | Single row: wallet icon + name + chevron, `{typography.label}`. |
| **category-chip** | Pill, 40px, icon + name. Selected: `{colors.accent}` fill. Income categories show a small `+` before the name. |
| **note-field** | Single-line text field, `{typography.body}`, hairline border, `{rounded.md}`, placeholder "Ghi chú (không bắt buộc)" in `{colors.ink-secondary}`. |
| **numpad-key** | 3×4 grid: 1–9, then a bottom row of `000` · 0 · backspace for zero-decimal currencies (VND), or decimal separator (`,` or `.` per locale) · 0 · backspace for currencies with minor units. `{colors.surface-sunken}` keys, `{typography.numpad}`. |
| **save-button** | Full-width, 48px, `{colors.accent}`. Label "Lưu" / "Save". Disabled (`{colors.ink-disabled}` text, sunken fill) until amount > 0. |
| **view-toggle** | Two-segment control "Tuần · Tháng", `{rounded.md}`, hairline border; selected segment `{colors.ink-primary}` fill with `{colors.surface-base}` text. |
| **month-switcher** | `‹ Tháng 11, 2026 ›` in `{typography.title}`. |
| **day-cell** | 44px visual square inside a 48dp hit area, 7-column grid. Shows date in `{typography.meta}` and compact day spend. Empty: `{colors.empty-day-fill}` fill with a small `{colors.empty-day}` dot (bujo "open task" signifier). Today: 1.5px `{colors.ink-primary}` ring. Future: `{colors.ink-disabled}` date, no fill. |
| **in-out-bars** | Two horizontal bars, income vs spending for the month, `{colors.income}` / `{colors.expense}`, values labeled at bar end. |
| **ranking-row** | Category name + amount + percent; under it a ranking-bar (`{colors.expense}` on `{colors.surface-sunken}`), length proportional to the category's share of the month's spending. |
| **trend-chart** | Daily spending columns for the month, single color `{colors.expense}`, today's column outlined. `[ASSUMPTION]` third chart type. |
| **wallet-card** | `{colors.surface-raised}`, `{rounded.md}`. Name + type icon left, balance right in `{typography.amount}`. Total wallet balance sits above the list as a headline-figure. |
| **wallet-form** | Bottom sheet: name field, type chips (Tiền mặt · Ngân hàng · Ví điện tử, each with its icon), opening balance via numpad-key grid, start-date chip, save-button. |
| **category-editor** | Bottom sheet: name field, type toggle (Chi · Thu) styled as view-toggle, icon grid (Phosphor, 5 columns), save-button. |
| **settings-row** | 56px, icon + label left, value or native toggle or chevron right, hairline divider. |
| **vote-form** | Vote surface body: tracker options as radio rows (`{typography.body}`), privacy note in `{typography.meta}`, one save-button-style submit "Gửi". Under "Khác": a note-field for an optional comment and, once text is typed, a consent checkbox row (unticked) with its warning in `{typography.meta}` / `{colors.ink-secondary}`. |
| **setup-step** | Full-screen paper step with the dot grid. A 48dp top bar: back (step 2) left, step counter "1/2" in `{typography.meta}` / `{colors.ink-secondary}` right. Question in `{typography.title}`. Step 1: two value cards (`{colors.surface-raised}`, hairline border, `{rounded.md}`), each the current choice as a glyph in `{typography.amount-display}` (language code "VI", currency symbol "₫") centred in a 72px column shared by both cards, single line, a longer symbol shrinks to fit beside its label and name, with "Đổi ›" in `{colors.ink-secondary}`; tapping opens a picker sheet. Step 2: amount centred in `{typography.amount-display}`, start date as plain `{typography.meta}` / `{colors.ink-secondary}` text (not a chip), one horizontally scrolling row of denomination chips (category-chip shape, `+500k` in `{typography.amount}`) that add to the amount with a brief scale tick (none under Reduce Motion), numpad-key grid (backspace is the Phosphor `backspace` icon), then text-button "Bỏ qua" in `{colors.ink-primary}` (accent stays on the primary action) beside a save-button-style "Xong". Primary "Tiếp" / "Xong" docked at the bottom. Status-bar content is dark on paper, light on ink. |
| **picker-sheet** | Native page sheet (iOS) / full-screen dialog (Android), `{colors.surface-raised}`, status-bar content matched to the scheme. Header: the dismiss on the leading edge (iOS: "Hủy" text-button in `{colors.ink-primary}`; Android: Phosphor `x` icon button labelled "Đóng"), then the title in `{typography.title}`. Options from data drawn as the notebook's ruled lines, like entry-rows: 56px rows inset by `{spacing.margin-mobile}` with a `{colors.border-hairline}` rule under each; the glyph as bare `{typography.title}` ink centred in a fixed 56px column (no tile), name in `{typography.body}`, code in `{typography.label}` / `{colors.ink-secondary}`, `{colors.accent}` check on the selected row. One level deep; closes on pick, dismiss, swipe or Back. |
| **confirm-dialog** | Native platform alert; no frontmatter tokens. Destructive action label in `{colors.danger}` where the platform allows. |
| **toast** | Bottom, above the tab bar, `{colors.ink-primary}` fill with `{colors.surface-base}` text, `{rounded.md}`. Optional "Hoàn tác / Undo" action in `{colors.accent-dark}` (light mode) / `{colors.accent}` (dark mode) for contrast. |
| **tab-bar** | Platform-native tab bar on `{colors.surface-base}`, hairline top divider, icon + label. |

## Do's and Don'ts

| Do | Don't |
|---|---|
| Notebook feel through dot grid, ruled rows, bujo signifiers | Handwriting or script fonts |
| Tabular, right-aligned amounts with a sign | Color as the only income/expense signal |
| One accent, reserved for the primary action | Accent on charts, categories, or decoration |
| 2–3 simple chart types, labeled values | Pies with many slices, stacked or 3D charts |
| Tone and paper carry hierarchy | Gradients, colored backgrounds behind totals |
| Neutral category icons in ink | Saturated category rainbows; red as a general "warning" fill |
| Empty days marked as open, inviting slots | Red "missed" or warning styling on empty days |
| Light and dark with identical structure | Ads, promo banners, badge counts |
