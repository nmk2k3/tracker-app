---
name: Trabit
description: Fast, forgiving personal finance notebook for mobile. Clean bullet-journal layout, readable type, honest numbers. Light and dark.
status: final
updated: 2026-12-14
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
  accent-fill: '#E1EAF3'
  income-fill: '#DEEFE4'
  expense-fill: '#F7E1DC'
  highlight: '#F9E08B'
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
  accent-fill-dark: '#22303D'
  income-fill-dark: '#1D3328'
  expense-fill-dark: '#3B2420'
  highlight-dark: '#3E4F63'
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
    bareBackground: 'none'
  pill-button:
    height: 48px
    rounded: '{rounded.full}'
    background: '{colors.accent}'
    text: '{colors.on-accent}'
    typography: '{typography.label}'
  round-button:
    size: 56px
    rounded: '{rounded.full}'
    background: '{colors.accent}'
    icon: '{colors.on-accent}'
  language-tile:
    minHeight: 140px
    rounded: '{rounded.lg}'
    background: '{colors.surface-raised}'
    border: '{colors.border-hairline}'
    selectedBorder: '{colors.accent}'
    badge: '{colors.accent}'
    typography: '{typography.body}'
  currency-chip:
    height: 40px
    rounded: '{rounded.full}'
    background: '{colors.surface-raised}'
    border: '{colors.border-hairline}'
    selectedBackground: '{colors.ink-primary}'
    selectedText: '{colors.surface-base}'
    typography: '{typography.label}'
  illustration:
    stroke: '{colors.ink-primary}'
    wash: '{colors.empty-day}'
    washOpacity: '0.26 light / 0.20 dark'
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
  day-switcher:
    height: 40px
    width: longest day label + 8px + two 48px arrow targets
    background: none
    typography: '{typography.label}'
    resetColor: '{colors.accent}'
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

The posture is calm, honest, and quick. Big numbers first, details on tap (borrowed from banking apps). No ads, no badges, no decorative illustration competing with the figures. The one exception is first-launch setup, which opens like the first page of a friend's notebook: a few pen-sketched landmarks and drawn flags to tap (see Illustration, Flags, Motion), never on a screen that shows money. The app should feel like it opens to a fresh page: the user is never behind; there is just a page with some blank days.

Light mode is warm paper; dark mode is deep ink on the same structure. Both are first-class and follow the system setting by default.

Icons come from one outline family, **Phosphor (regular weight)** `[ASSUMPTION]`, drawn in ink colors: category, wallet-type, tab-bar, and settings icons alike; on Home's feed a category icon takes its row's income or expense colour (2026-12-14). No filled or multicolor icons.

## Colors

The palette is paper, ink, and three working colors. All hex values are `[ASSUMPTION]`; `surface-base` is taken from the brainstorm keepsake's paper tone (`#FBF8F1`).

**Dark mode mapping:** every `{colors.X}` named in this file resolves to `{colors.X-dark}` in dark mode. Exception: toast (see Components → toast).

- **Paper (`{colors.surface-base}` / `{colors.surface-base-dark}`)**: the canvas on Home, Calendar, Overview, and Wallets. Carries the dot grid.
- **Raised (`{colors.surface-raised}`)**: sheets, cards, and wallet cards. Separated from paper by tone, not shadow.
- **Sunken (`{colors.surface-sunken}`)**: numpad keys, bar tracks, inactive fills.
- **Ink (`{colors.ink-primary}`, `{colors.ink-secondary}`)**: all text and icons. Secondary ink for labels, dates, and meta.
- **Dot grid (`{colors.dot-grid}`)**: 1px dots at `{spacing.dot-grid-pitch}`. Decorative only; never sits behind numbers inside cards or sheets.
- **Accent, ink blue (`{colors.accent}`)**: the primary action only (the add button, Save, selected category chip, focus ring, links; on setup also the selected language tile's ring and check badge, Next and the round check). Never used for data.
- **Income (`{colors.income}`) and Expense (`{colors.expense}`)**: used only on amounts and chart marks. Amounts also carry a sign (`+` / `−`), so color is never the only signal.
- **Transfer (`{colors.transfer}`)**: neutral ink; transfers are neither income nor spending and must not look like either.
- **Empty day (`{colors.empty-day}` on `{colors.empty-day-fill}`)**: amber marker for days with no entries in the calendar grid. Inviting, not alarming: this is not an error color. The same amber, at low opacity, is the single wash colour of the setup sketches (see Illustration).
- **Fills and highlight (2026-12-14, user decision: Home needed colour and highlights, not only type):** `{colors.accent-fill}`, `{colors.income-fill}` and `{colors.expense-fill}` are faint tints of their colour, used only as small shapes on Home: the disc behind a feed row's icon (income or expense tint, sunken for transfers, the icon in the kind's colour), the day's spending tag, the "Ghi bù" pill and a logged day's disc in the week strip. `{colors.highlight}` is the marker-pen stroke behind the page title (marker yellow on paper, ink blue-grey on dark). Never a full-width slab or a card behind the figures. Text on a fill keeps its colour's 4.5:1 (accent on accent-fill 5.5:1 light / 6.2:1 dark; expense on expense-fill 5.2:1 / 6.5:1).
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
- `{rounded.full}`: chips, the add button, the round-button, the pill-button, progress dots and check badges.

Soft-cornered paper, not bubbly. No other pill shapes.

## Illustration

Approved system change (setup revision 2, 2026-12-05). Illustrations exist only on first-launch setup, one per language tile, and are drawn as a notebook pen sketch, never clip-art:

- **Line carries the form.** One ink weight (`{colors.ink-primary}`, 2.4 units on a 120-unit square, about 2dp at 96dp), round caps and joins, and a visible hand: paths are left open where the pen lifts, corners overshoot or fall short by a unit or two, long verticals bow 2–3 units, closed outlines close past their start. No ruler-straight rectangles, no flat fills under a thin outline, no hatching engine.
- **One loose colour wash, not a fill per shape.** One or two wash blobs per subject in `{colors.empty-day}` (the notebook's highlighter amber), laid 3–6 units off register from the lines, spilling past the outline in places and leaving paper gaps (the pagoda's wash misses the pillar and the pond's left end; Big Ben's leaves the spire tip and the clock face, cut out even-odd, as paper). Opacity 0.26 on light paper; 0.20 on dark, where the blobs land near `#4A3E2B` on `#24221F` (about 1.5:1), a faint highlighter glow rather than a brown slab.
- **One subject per tile**, recognisable at a glance at 96–120dp: Tiếng Việt is Chùa Một Cột (the hall under its upswept roof on one pillar over the lotus pond); English is Big Ben (spire, belfry, clock, shaft). Each sketch's ink stays at or under 60 path commands. Drawn at 96dp inside a 140dp tile.
- **Data, not code.** Sketches live in `src/ui/landmark-sketches.ts` keyed by landmark id; each language names its landmark in `LANGUAGE_LANDMARKS` (`platform/i18n`), so a new language without a sketch fails typecheck. Each stroke stores its measured length for the draw-in; re-measure when a path changes.
- Decorative: hidden from assistive tech; the tile's endonym is its label.

## Flags

A currency shows its country's flag as a small round mark (20dp in chips and beside the setup amount), clipped to a disc with a 1px `{colors.border-hairline}` ring, drawn as SVG (never an emoji). Simplified to read at 20dp: Viet Nam is the red disc with the yellow five-point star; the United States is seven stripes with a blue canton and no stars. Flag colours are the flags' own (not theme tokens) and do not change in dark mode; only the ring follows the theme. Each currency names its flag in `CURRENCIES` (`flag: 'vn' | 'us'`). Decorative: the code or name beside it carries the meaning.

## Motion

Motion is feedback, never decoration, and every move is skipped under Reduce Motion (iOS) / Remove animations (Android). Until the OS answers that query, nothing animates.

- **Sketch draw-in (setup signature move).** The first time step 1 shows, the whole tile grid draws in on ONE timeline owned by the grid: one shared ink value (JS driver, since stroke dash offsets cannot run natively) and one shared wash value (native driver), both run once, linearly, for `(tiles − 1) × 60 + 550` ms (610ms for two tiles, never over 800ms). Each tile reads its own slice by interpolation, its stagger built into the input range: tile *i*'s ink runs over [i·60, i·60 + 550] ms with a cubic ease-out, and within it stroke *j* of *n* draws over `[j/n·0.4, 0.6 + j/n·0.4]` of the tile's progress, so strokes follow one another like a pen. Tile *i*'s wash fades in over 240ms from 55% of its ink (an eased curve given as points, so it stays on the native driver), so colour arrives while the last strokes settle. Every stroke of every tile updates in the same frame. The timeline starts only once step 1 has been presented on screen (two animation frames after mount), so the first frame that shows the heading shows no ink; the setup screen itself appears in place with no stack entry slide, laid out inside the safe area from its first frame (insets as padding from a provider seeded with the window metrics). The drawing is hidden only until the Reduce Motion answer arrives; with Reduce Motion on, or when the user comes back to step 1, the finished sketches show at once. Switching the language re-renders the tiles but never remounts them, so the draw-in does not replay. An interrupted draw-in finishes rather than staying half drawn.
- **Check badge pop.** When the user picks a language tile, its 24dp accent check badge springs from 40% to full size (native driver, slight overshoot). The preselected tile's badge does not pop.
- No other decorative motion on setup.

## Components

Visual references: [`mockups/key-home.html`](mockups/key-home.html) (Home, light + dark), [`mockups/key-entry-sheet.html`](mockups/key-entry-sheet.html) (entry-sheet with sticky past date), [`mockups/key-calendar.html`](mockups/key-calendar.html) (week and month grids), [`mockups/key-overview.html`](mockups/key-overview.html) (in-out-bars, ranking-row, trend-chart), [`mockups/key-wallets.html`](mockups/key-wallets.html) (wallet-cards, transfer-sheet), [`mockups/key-first-launch.html`](mockups/key-first-launch.html) (setup-step). **This spine wins on any conflict with a mockup.**

| Component | Visual spec |
|---|---|
| **headline-figure** | Redrawn 2026-12-14 (user decision: the heavy figures read too blunt). Two side by side, equal weight, on Home, on paper with the dot grid, 12dp under the page-title. No card behind them. Each: an 8dp key dot (`{colors.income}` for "Còn lại", `{colors.expense}` for "Đã chi tháng này") and the label in `{typography.meta}` / `{colors.ink-secondary}`, then the figure in Inter 500, 24/30px, tabular, `{colors.ink-primary}`; the currency symbol (and the space before a trailing one) at 0.6 of the figure's size in `{colors.ink-secondary}`. Under the pair, full width and 12dp below, a 6dp split bar on a `{colors.surface-sunken}` track: an `{colors.income}` segment for what is left and an `{colors.expense}` segment for the month's spending, in proportion (a negative balance counts as nothing left), 3dp apart, both fully rounded; a non-zero spending share is never thinner than 12dp. Decorative (the figures carry the numbers and are spoken). The week-strip follows 32dp below. |
| **entry-row** | 56px. Category icon (20px, in the amount's colour) on a 36dp disc tinted `{colors.expense-fill}` / `{colors.income-fill}` (`{colors.surface-sunken}` for transfers) (2026-12-14) · label in `{typography.body}` (category name, or note if present) · `{typography.meta}` wallet name under it · amount right-aligned in `{typography.amount}`, `{colors.income}` with `+` or `{colors.expense}` with `−`; transfers in `{colors.transfer}` with `→` between wallet names. Hairline divider. |
| **day-group-header** | Date in `{typography.label}`, day total (expense only) right-aligned as a tag: `{typography.meta}` 600 in `{colors.expense}` on an `{colors.expense-fill}` pill (2026-12-14). Sits between entry-row groups. |
| **page-title** | Home's head (2026-12-13, replacing the app name): the current month ("Tháng 12" · "December") in Inter 600, 40/48px, -0.8px tracking, `{colors.ink-primary}`, the page's one display moment, like the head of a bullet-journal monthly spread; the year beside it on the same baseline in `{typography.title}` at 400 / `{colors.ink-secondary}`. Read as one header ("Tháng 12, 2026"). Moves on at midnight with today. A `{colors.highlight}` marker stroke, tilted -1.5°, runs behind the lower half of the month word (2026-12-14). |
| **week-strip** | Home, under the headline figures, once an entry exists (2026-12-13; coloured 2026-12-14). The week holding today, Monday to Sunday: seven equal columns that reach 8dp into the page margins (seven 48dp targets on 360dp, as the Calendar grid), each 80dp tall. Each column: the weekday initial in `{typography.meta}` / `{colors.ink-secondary}`, the day number in `{typography.label}` in a 34dp slot, and under it a 6dp mark in a slot that is always kept. Today: a 40dp-wide `{colors.accent}` pill around its initial and number, both in `{colors.on-accent}` 600, the strip's one solid shape. Logged: the number in `{colors.accent}` 600 on an `{colors.accent-fill}` disc, over a `{colors.accent}` bullet. Past with nothing logged: a dashed 1.5dp `{colors.empty-day}` ring around the `{colors.ink-secondary}` number, over the `{colors.empty-day}` dot (open, never a warning). After today: `{colors.ink-disabled}` number, no mark, not tappable. Tap → the sticky date moves to that day and the entry sheet opens. Spacing groups the page in two units: the month (page-title, then the figures 16dp under it) and its days (the strip 32dp under the figures, the feed straight under the strip). |
| **open-day slot** | Home feed, between day groups (2026-12-13; coloured 2026-12-14); only for days before this week, which the week-strip already shows. A 48dp line, no divider: in the 36dp icon column a dashed 1.5dp `{colors.empty-day}` ring with the 8px empty-day dot inside, the run ("9/12 – 12/12", or "Hôm qua 12/12" for one day) in `{typography.label}` / `{colors.ink-secondary}` with " · Chưa ghi" in regular weight, and "Ghi bù" at the end as a small pill sized to its word: `{typography.label}` 600 `{colors.accent}` on `{colors.accent-fill}`. The whole line is the tap target. |
| **add-button** | 56px circle, `{colors.accent}`, plus glyph in `{colors.on-accent}`. Bottom-right, above the tab bar `[ASSUMPTION]`. |
| **day-switcher** | Replaces the date-banner (2026-12-10). Removed from Home (2026-12-13), whose header is the title alone; kept for a one-day view's header. A compact 40px row centred in the header, with no fill and no outline: it sits on the page like the title, between the title (left) and a round "↺" button (right); the two sides share the spare width, so it stays centred. Inside: "‹" · the sticky day ("Hôm nay" in 600 weight with "11/12" in ink-secondary; a weekday further back; the year when it differs) · "›". The day's slot is as wide as the longest label the year can show (measured), so the carets hug the words and never move; their 48dp targets reach outwards. The middle is a swiper: drag sideways or use the arrows to move a day (never past today); tap the day for the month picker in a form sheet. Its colours never change with the day; away from today the 40px round "↺" icon button (`{colors.accent}`, spoken "Về hôm nay") appears at the end of the header, in a slot that is always reserved. |
| **survey-card** | Home teaser card, `{colors.surface-raised}` with hairline border: one-line question in `{typography.body}`, accent text-button "Bình chọn", close `×` in `{colors.ink-secondary}`. |
| **empty-state** | Centered on paper: one line in `{typography.body}` / `{colors.ink-secondary}`, one text-button in `{colors.accent}`. No illustration `[ASSUMPTION]`. |
| **entry-sheet** | Bottom sheet, `{colors.surface-raised}`, `{rounded.lg}` top corners. Top to bottom: amount in `{typography.amount-display}` · date-chip row · a `{colors.border-hairline}` rule at the margins (separates "when" from "what") · wallet selector · category-chip grid · optional note field · numpad-key grid · save-button. |
| **transfer-sheet** | Same shell as entry-sheet. Amount in `{typography.amount-display}` / `{colors.transfer}`; From and To wallet rows joined by a `→` glyph; date-chip row; numpad-key grid; save-button. No category grid. |
| **date-chip** | Pill, `{typography.label}`. Unselected: hairline border, ink text. Selected: `{colors.ink-primary}` fill, `{colors.surface-base}` text. When a past date is picked from the calendar, the chip shows that date as its label. |
| **date-picker-inline** | Month grid that expands inside the entry-sheet under the date-chip row; same 7-column layout as day-cell but with 36px cells and no amounts. Selected day in ink fill; future days `{colors.ink-disabled}`. |
| **wallet-selector** | Single row: wallet icon + name + chevron, `{typography.label}`. |
| **category-chip** | Pill, 40px, icon + name. Selected: `{colors.accent}` fill. Income categories show a small `+` before the name. |
| **note-field** | Single-line text field, `{typography.body}`, hairline border, `{rounded.md}`, placeholder "Ghi chú (không bắt buộc)" in `{colors.ink-secondary}`. |
| **numpad-key** | 3×4 grid: 1–9, then a bottom row of `000` · 0 · backspace for zero-decimal currencies (VND), or decimal separator (`,` or `.` per locale) · 0 · backspace (Phosphor `backspace` icon) for currencies with minor units. Long-press on backspace clears, also offered as a "clear" accessibility action. Two appearances: `keys` (entry and transfer sheets) draws `{colors.surface-sunken}` keys with `{spacing.2}` gaps; `bare` (setup) draws the digits only, 56px rows with no fills and no gaps, press feedback from the tap target's pressed opacity. `{typography.numpad}` in both. |
| **pill-button** | A compact primary action sized to its label: 48px high, `{rounded.full}`, `{colors.accent}` fill, `{typography.label}` in `{colors.on-accent}`, optional trailing Phosphor icon (setup "Tiếp →"). Sits at the end of a row, never full width. Disabled: sunken fill, `{colors.ink-disabled}` text. |
| **round-button** | 56px `{colors.accent}` circle carrying one Phosphor icon in `{colors.on-accent}`; its label is spoken, not shown. Same soft shadow as the add button in light, none in dark. Setup's "Xong" (check). Disabled: sunken fill, `{colors.ink-disabled}` icon. |
| **language-tile** | Setup step 1, two-column grid with `{spacing.3}` gaps: `{colors.surface-raised}`, `{rounded.lg}`, 2px `{colors.border-hairline}` border, at least 140px tall; the 96dp landmark sketch above the endonym in `{typography.body}`, centred, up to two lines, never shrunk. Radio role. Selected: 2px `{colors.accent}` border and a 24dp `{colors.accent}` check badge (on-accent check) at the top right. With more than four languages, three tiles (always including the selected one) and a "more" tile (Phosphor `globe-simple` in `{colors.ink-secondary}`, "Ngôn ngữ khác") that opens the picker-sheet. |
| **currency-chip** | Pill, 40px inside a 48dp target: round flag (20dp) + ISO code in `{typography.label}`. Unselected: `{colors.surface-raised}` with hairline border, ink text. Selected: `{colors.ink-primary}` fill, `{colors.surface-base}` text (as date-chip). Radio role, spoken as "Việt Nam đồng, VND". One chip per entry in `CURRENCIES`; the row wraps. |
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
| **setup-step** | Full-screen paper step with the dot grid; status-bar content dark on paper, light on ink. A 48dp top bar: progress dots centred (one 6px dot per step in `{colors.ink-disabled}`, the current one a 20×6 `{colors.ink-primary}` dash; read as "Bước 1 trên 2"), back on the leading edge (step 2: icon only, Phosphor `caret-left` on iOS, `arrow-left` on Android, labelled "Quay lại"), "Bỏ qua" on the trailing edge (step 2: `{typography.label}` in `{colors.ink-primary}` on a 48dp target that mirrors the back icon, its text flush right on the 16dp content margin). The two side slots have equal width, so the dots stay centred on the screen. Question in `{typography.title}`, balanced line breaks (no lone last word at large font sizes), `{spacing.5}` above and `{spacing.4}` below. **Step 1:** friendly title ("Chào bạn, bắt đầu thôi"), a "Ngôn ngữ" label in `{typography.label}` / `{colors.ink-secondary}`, the language-tile grid (device language preselected), a "Tiền tệ" label, the currency-chip row (VND preselected), a `{typography.meta}` note, then the pill-button "Tiếp" at the bottom right. The title and the labelled groups start at the top, directly under the progress-dot bar; the Tiếp row stays docked at the bottom, and any leftover height falls between the helper line and the Tiếp row (user decision 2026-12-06, over the thumb-zone placement). At large font sizes the page scrolls. No value cards. **Step 2:** the amount in `{typography.amount-display}` (tabular, single line, shrinks to fit) alone and centred on the page axis, using the full content width; a `{colors.border-hairline}` ruled line under it like an entry row; under that, on the same axis, the currency's 16dp round flag and "VND · Tính từ hôm nay" in `{typography.meta}` / `{colors.ink-secondary}` (plain text, not a chip or control; wraps inside the margin at any font size). Nothing hangs off the figure's line. Then the `bare` numpad, and a footer with any error in `{typography.label}` / `{colors.danger}` on the left and the round-button check ("Xong") centred under the numpad's third column, above the safe area (the footer repeats the numpad's three equal columns: error across the first two). No denomination suggestions. Done is allowed at 0; Skip saves 0; Android Back returns to step 1. |
| **picker-sheet** | Native page sheet (iOS) / full-screen dialog (Android), `{colors.surface-raised}`, status-bar content matched to the scheme. Header: the dismiss on the leading edge (iOS: "Hủy" text-button in `{colors.ink-primary}`; Android: Phosphor `x` icon button labelled "Đóng"), then the title in `{typography.title}`. Options from data drawn as the notebook's ruled lines, like entry-rows: 56px rows inset by `{spacing.margin-mobile}` with a `{colors.border-hairline}` rule under each; the glyph as bare `{typography.title}` ink centred in a fixed 56px column (no tile), name in `{typography.body}`, code in `{typography.label}` / `{colors.ink-secondary}`, `{colors.accent}` check on the selected row. One level deep; closes on pick, dismiss, swipe or Back. On setup it appears only as the language overflow (more than four languages), opened from the "more" tile; the currency list is chips, not a sheet. |
| **confirm-dialog** | Native platform alert; no frontmatter tokens. Destructive action label in `{colors.danger}` where the platform allows. |
| **toast** | Bottom, above the tab bar, `{colors.ink-primary}` fill with `{colors.surface-base}` text, `{rounded.md}`. Optional "Hoàn tác / Undo" action in `{colors.accent-dark}` (light mode) / `{colors.accent}` (dark mode) for contrast. |
| **tab-bar** | Platform-native tab bar on `{colors.surface-base}`, hairline top divider, icon + label. |

## Do's and Don'ts

| Do | Don't |
|---|---|
| Notebook feel through dot grid, ruled rows, bujo signifiers | Handwriting or script fonts |
| Tabular, right-aligned amounts with a sign | Color as the only income/expense signal |
| One accent hue for actions and today; its faint fill for small tags and the logged days | Accent on charts or categories; full-width accent slabs |
| 2–3 simple chart types, labeled values | Pies with many slices, stacked or 3D charts |
| Tone, paper and small tinted shapes carry hierarchy | Gradients, cards or colored slabs behind totals |
| Category icons in their kind's colour on a faint disc | Saturated category rainbows; red as a general "warning" fill |
| Empty days marked as open, inviting slots | Red "missed" or warning styling on empty days |
| Light and dark with identical structure | Ads, promo banners, badge counts |
