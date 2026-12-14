---
name: Trabit
status: final
updated: 2026-11-30
sources:
  - ../../briefs/brief-tracker-app-2026-11-29/brief.md
  - ../../briefs/brief-tracker-app-2026-11-29/addendum.md
  - ../../../specs/spec-tracker-app/SPEC.md
  - ../../../brainstorming/brainstorm-tracker-app-extensible-2026-11-29/brainstorm-intent.md
  - ../../architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md
---

# Trabit v1 — Experience Spine

> Fast-path spine. Choices not stated in the sources carry `[ASSUMPTION]`; every tag in both spines is pending founder confirmation, and Open Questions lists the highest-impact ones. Capability IDs (CAP-1…CAP-9) refer to `SPEC.md`. Visual identity lives in `DESIGN.md`; this file owns behavior. SPEC companions (`tracker-core.md`, `finance-rules.md`, `rejected-alternatives.md`, `deferred-scope.md`) are inherited through `SPEC.md`.

Visual references: [`mockups/key-home.html`](mockups/key-home.html) (Flows 2, 5), [`mockups/key-entry-sheet.html`](mockups/key-entry-sheet.html) (Flows 1, 2), [`mockups/key-calendar.html`](mockups/key-calendar.html) (Flows 1, 8), [`mockups/key-overview.html`](mockups/key-overview.html) (Flow 4), [`mockups/key-wallets.html`](mockups/key-wallets.html) (Flow 3), [`mockups/key-first-launch.html`](mockups/key-first-launch.html) (Flow 5). Other surfaces are spine-only by choice. **The spines win on any conflict with a mockup.**

## Foundation

- **Form factor:** single-surface mobile app, Android and iOS with parity, one cross-platform codebase. Portrait only `[ASSUMPTION]`. No web, no tablet layout.
- **UI system:** none named. Inherits platform conventions for navigation, back gesture, sheets, system dialogs, biometric prompts, and font scaling. `DESIGN.md` is the visual identity reference.
- **Theme:** light and dark, following the system setting by default; override in Settings.
- **Languages:** Vietnamese and English at launch. Default is Vietnamese when the device language is Vietnamese, and English otherwise (architecture AD-12).
- **Connectivity:** fully offline. No signup, no account. The only network call is submitting a survey vote (CAP-9).
- **CAP-8** (tracker core) is internal; v1 has no UI for it.
- **Native controls:** confirm-dialog and toggles inside settings-row are platform-native; only their copy is specified here.
- **App lock:** none in v1 (cut by the founder on 2026-11-30; architecture AD-13).
- **Extensibility:** v1 shows only the finance tracker, but surface names and patterns (Home, Calendar grid, entry sheet, Goals later) are chosen so later trackers slot in without renaming. Home becomes the multi-tracker "Today" surface later.

## Glossary

Labels are identical in both spines and in the UI.

| Term | vi / en label | Meaning |
|---|---|---|
| Money left | Còn lại / Money left | Sum of all wallet balances (archived wallets always hold 0). |
| Money spent | Đã chi tháng này / Spent this month | Sum of this month's expense entries; transfers excluded. |
| Day total | — | Sum of a day's expense entries; income and transfers excluded (architecture AD-6). |
| Wallet | Ví / Wallet | Cash, a bank account or an e-wallet, with its own opening balance and start date. |
| Transfer | Chuyển tiền / Transfer | Money moved between two wallets; neither income nor expense. |
| Category | Danh mục / Category | Typed income or expense; decides the entry's side. |
| Sticky date | — | The entry date that persists across consecutive entries until reset. |
| Empty day | Ngày chưa ghi / Unlogged day | A past date, or today, with no entries or transfers (architecture AD-6, "Logged day"). |

## Information Architecture

| Surface | Reached from | Purpose | CAP |
|---|---|---|---|
| **First launch** | Cold open, first time only | Pick language and currency (default VND); optionally set opening balance and start date for the default "Tiền mặt" (Cash) wallet. Skippable. | CAP-4 |
| **Home** | Tab 1; default on open | The month as the page title, headline figures (money left, money spent this month), the week strip, add-button, recent entries grouped by day. The 2-second glance: how the month is going and whether this week is logged (2026-12-13). | CAP-1, CAP-7 |
| **Entry sheet** | add-button; empty day-cell; "+" on Day detail; edit an entry-row | Create or edit an income/expense entry. | CAP-1, CAP-2 |
| **Calendar** | Tab 2 | Week or month grid; empty days marked; tap day → Day detail or Entry sheet. | CAP-3 |
| **Day detail** | Tap a day-cell that has entries | Entries for that date, day total, "+" preset to that date. | CAP-3 |
| **Overview** | Tab 3; tap a headline-figure on Home | Month: in vs out, spending ranking by category, daily trend. Month switcher. | CAP-7 |
| **Category entries** | Tap a ranking-row | Entries of one category in the selected month. | CAP-7 |
| **Wallets** | Tab 4 | Total balance and wallet list; add wallet; start a transfer. | CAP-4, CAP-5 |
| **Wallet detail** | Tap a wallet-card | Balance, opening balance and start date, that wallet's entries and transfers. Edit/archive wallet. | CAP-4 |
| **Transfer sheet** | Wallets "Chuyển tiền"; Wallet detail | Move money between two wallets. | CAP-5 |
| **Settings** | Gear icon in Home header `[ASSUMPTION]` | Language, currency (read-only after setup `[ASSUMPTION]`), theme, Categories, Vote, "Dữ liệu của bạn", privacy policy, about. | — |
| **Categories** | Settings | List income and expense categories; add, rename, change icon, archive. | CAP-6 |
| **Vote** | Settings; a one-time card on Home 14 days after install | Vote for the next tracker; submit is the only network call. | CAP-9 |

Navigation: platform tab bar with four tabs (Home · Calendar · Overview · Wallets) `[ASSUMPTION]`. Sheets stack one level deep; the entry sheet never opens another sheet over itself (the calendar picker is inline).

Every surface is reached by at least one Key Flow below (Day detail via Flow 8; Wallet detail, Settings and Categories via Flow 9).

## Voice and Tone

Microcopy. Brand posture lives in `DESIGN.md.Brand & Style`. Friendly and plain; no AI persona, no character voice, no guilt.

| Do | Don't |
|---|---|
| "Hôm qua chưa có khoản nào, ghi bù không?" / "Nothing logged yesterday. Add it now?" | "Bạn đã bỏ lỡ 3 ngày!" / "You missed 3 days!" |
| "Đã lưu" / "Saved" (toast, ~2s) | "Giao dịch đã được lưu thành công ✓" |
| "Chưa có khoản nào trong tháng này." / "No entries this month yet." | Blank screens, or "No data" |
| "Chuyển tiền không tính là chi tiêu." (helper on Transfer sheet) | Accounting jargon ("ghi nợ", "debit/credit") |
| Short sentences, sentence case, numbers formatted per `DESIGN.md.Typography`. | Exclamation stacks, emoji in system copy, all caps. |

## Component Patterns

Behavioral. Visual specs live in `DESIGN.md.Components`.

| Component | Behavioral rules |
|---|---|
| **headline-figure** | Values per Glossary. Tap "Còn lại" → Wallets tab; tap "Đã chi tháng này" → Overview for the current month `[ASSUMPTION]`. |
| **entry-row** | Tap → Entry sheet in edit mode (a transfer row opens transfer-sheet in edit mode). Swipe left → delete with Undo toast (no confirm dialog), for entries and transfers alike. Long-press: none. |
| **day-group-header** | Not interactive. Category entries uses the same grouping. |
| **week-strip** | Home (2026-12-13): this week, Monday to Sunday, as bujo marks under bare day numbers: a filled ink bullet for a logged day, the amber empty-day dot for an open past day, a ring around today, later days faint and inert. Tap a day up to today → the sticky date moves to it and the Entry sheet opens. Spoken per day: "Thứ Năm 3/12, chưa ghi". |
| **open-day slot** | Home feed (2026-12-13): each run of days before this week (this week is the week-strip's) with nothing logged between the logged days shown, and from the newest one up to the week's Monday (today is never one), is one line: "9/12 – 12/12 · Chưa ghi" (one day: "Hôm qua 12/12 · Chưa ghi") with "Ghi bù". Tap → the sticky date moves to the run's first day and the Entry sheet opens; after a save the add-button keeps logging on that day (sticky) until the user picks another chip. Never framed as failure. |
| **add-button** | Opens Entry sheet with the sticky date (see State Patterns), last-used wallet, numpad active. Visible on Home and Calendar; hidden on Overview, Wallets, and Settings. |
| **day-switcher** | Replaces the date-banner (2026-12-10). Not on Home (user decision 2026-12-13): Home is the glance across days, and the switcher changed nothing on it. It belongs to a one-day view (Day detail, Calendar), centred in that view's header: the sticky date, with "‹ ›" and a sideways swipe to move a day (never past today), and a tap on the day for the month picker. While the sticky date is not today, a round "↺" button ("Về hôm nay") resets it. |
| **survey-card** | Home teaser, shown once, 14 days after install (`core.installedOn`). "Bình chọn" → Vote surface. `×` dismisses it for good; Vote stays reachable from Settings. Disappears after a vote is sent. |
| **empty-state** | One message + one action that resolves it (for example, "Ghi khoản đầu tiên" → Entry sheet). |
| **entry-sheet** | Opens with amount focused on the numpad. Only amount is required; Save stays disabled until amount > 0. Category defaults to none: saving without one files as "Khác / Other" (expense). Income vs expense comes from the category. Tapping Save closes the sheet and shows the "Saved" toast. Swiping down with unsaved input asks "Bỏ khoản này?" (discard). Edit mode adds Delete. |
| **transfer-sheet** | From wallet, To wallet, amount (numpad), date chips (same sticky rule as the entry sheet), optional note. Save disabled until amount > 0 and the wallets differ. Never asks for a category. |
| **date-chip** | Row: Hôm nay · Hôm qua · Hôm kia · Lịch. Selecting one sets the date and makes it **sticky**: it persists across consecutive entries until the user changes it, the app cold-starts, or the app returns to the foreground on a new calendar day (architecture AD-7). "Lịch" expands an inline month picker; future dates disabled `[ASSUMPTION]`. |
| **date-picker-inline** | Opened by the "Lịch" date-chip; expands in place inside the sheet (no second sheet). Tapping a day selects it, makes it sticky, and collapses the picker. Future days disabled. |
| **wallet-selector** | Defaults to last-used wallet. Tap → inline list of wallets. Hidden when only one wallet exists. |
| **category-chip** | Defaults: Ăn uống, Đi lại, Mua sắm, Hóa đơn, Giải trí (expense); Lương / Thu nhập (income); fallback Khác (expense). Grid ordered by usage frequency, expense first, then income `[ASSUMPTION]`. Tap selects (single select). Last chip "+ Mới" creates a category inline (name + income/expense), then selects it. |
| **note-field** | Optional, single line, up to 100 characters `[ASSUMPTION]`. If filled, it replaces the category name as the entry-row label. |
| **numpad-key** | Digits append; `000` appends three zeros (zero-decimal currencies only); for currencies with minor units the decimal key appears instead, accepts one separator, and allows at most the currency's number of decimals; backspace removes one digit; long-press backspace clears. Max 12 digits. Live-formats the amount with grouping. |
| **save-button** | Saves, closes sheet. Haptic tick on success (platform light impact). |
| **view-toggle** | Calendar "Tuần · Tháng". Defaults to Tuần (week) `[ASSUMPTION]`; remembers the last choice. |
| **month-switcher** | Arrows and horizontal swipe change month/week. Cannot go past the current month. |
| **day-cell** | An empty day-cell (past date or today, no entries or transfers) → Entry sheet with that date preset (and made sticky). Cell with entries → Day detail. Future cells inert. Visual cell is 44px but the hit area is 48dp. |
| **in-out-bars** | Read-only; values always labeled. Transfers excluded. |
| **ranking-row** | Sorted by amount, descending. Tap → Category entries for that month. |
| **trend-chart** | Tap a column → Day detail for that date. |
| **wallet-card** | Tap → Wallet detail. Balance = opening balance + entries + transfers in − transfers out (CAP-4). |
| **wallet-form** | Create/edit wallet: name (required), type (Tiền mặt · Ngân hàng · Ví điện tử), opening balance (default 0, never negative in v1; architecture AD-5), start date (default today; cannot move after the wallet's earliest entry or transfer). Editing the opening balance recomputes the balance; history is untouched. Type is stored as a key (`cash` · `bank` · `ewallet`). |
| **category-editor** | Create/edit category: name (required, unique), type Chi/Thu (fixed at creation; architecture AD-10), icon. Opened from "+ Mới" in the entry sheet (returns with the new category selected) or from Categories. |
| **settings-row** | Tap → sub-surface, or flip a native toggle in place. |
| **vote-form** | Single choice from the tracker list (gym, habits, sleep, reading, notes, Khác). Choosing "Khác" shows an optional comment field (≤ 200 characters). When text is typed, a consent checkbox appears, unticked: "Gửi kèm ý kiến này lên máy chủ (nội dung sẽ rời khỏi điện thoại)". Without the tick, only the choice is sent and the text is discarded. Nothing is sent until "Gửi". Before sending, the form states what is sent: "Chỉ gửi lựa chọn của bạn, ẩn danh." (plus "và ý kiến bạn đã đồng ý gửi" when ticked). After submit, shows the user's choice; one vote per install `[ASSUMPTION]`. Rules: architecture AD-11. |
| **setup-step** | First launch only. Step 1 language + currency (preselected from device; VND default), step 2 optional opening balance for "Tiền mặt". Back returns to step 1. |
| **confirm-dialog** | Used only for discarding unsaved input, deleting an empty wallet or category, and archiving a wallet. Two buttons; destructive one labeled with the verb ("Bỏ", "Xóa", "Lưu trữ"). |
| **toast** | 2s; carries Undo for deletes; announced to screen readers. |
| **tab-bar** | Re-tapping the active tab scrolls to top / returns to the current month. |

## State Patterns

| State | Surface | Treatment |
|---|---|---|
| Cold open | Any | Opens to Home in < 1s from local storage. No splash beyond the OS launch screen. |
| First launch | First launch | Two short steps (language + currency, then optional opening balance). "Bỏ qua" on step 2 creates a "Tiền mặt" wallet with 0 balance. No tutorial. |
| Empty (no entries ever) | Home | Headline figures show 0; list area shows empty-state "Ghi khoản đầu tiên". |
| Empty month | Overview, Category entries | "Chưa có khoản nào trong tháng này." Charts hidden, not drawn empty. |
| Empty days | Calendar | Past days, or today, with no entries or transfers show the empty-day marker. Summary line above grid: "3 ngày chưa ghi trong tuần này" `[ASSUMPTION]`. Never framed as failure. |
| Sticky date active (not today) | Entry sheet, Calendar | The selected chip shows the past date; on a one-day view the day-switcher shows it, with "↺ Hôm nay". Home does not show it (2026-12-13). |
| Negative wallet balance | Wallets, Home | Shown with `−`, no alert. Balances are honest, not policed. |
| Validation | Entry sheet, Transfer sheet | See entry-sheet and transfer-sheet. No error popups. |
| Unsaved input dismissed | Entry sheet, Transfer sheet | See entry-sheet and confirm-dialog. |
| Delete | entry-row, Wallet detail, Categories | Entry or transfer: undo toast. Wallet or category with no entries: delete with confirm-dialog. Category with entries: archive only. Wallet with entries: archive only, and only when its balance is 0. |
| Archived wallet | Wallets, Home, selectors | Archiving is allowed only at a 0 balance (architecture AD-6); otherwise "Lưu trữ" is disabled with the hint "Chuyển hết tiền sang ví khác trước khi lưu trữ." Archived wallets are hidden from wallet-selector and transfer-sheet, are listed under a collapsed "Đã lưu trữ" section in Wallets; Wallet detail offers "Bỏ lưu trữ". Editing, deleting or undoing anything that would change an archived wallet's balance is blocked with "Ví này đã lưu trữ. Bỏ lưu trữ để sửa." (architecture AD-6). |
| Archived category | Entry sheet, Overview | Hidden from the category-chip grid; past entries keep it and it still shows in the ranking and Category entries. "Khác" cannot be archived or deleted. |
| Only one wallet | Wallets | "Chuyển tiền" stays enabled and opens wallet-form with the hint "Cần ít nhất 2 ví để chuyển tiền" `[ASSUMPTION]`. |
| Last entry of a day deleted | Day detail | Day detail shows empty-state "Chưa có khoản nào ngày này." with "+"; the day-cell becomes an empty day. |
| Local write fails | Entry sheet, Transfer sheet, wallet-form | Sheet stays open with input intact; inline message "Chưa lưu được. Thử lại." No data loss. |
| Offline | All | Normal state; no banners. |
| Vote send fails | Vote | "Chưa gửi được. Thử lại khi có mạng." Choice kept; retry button. Never retried in the background `[ASSUMPTION]`. |
| Large amounts | Headline figures, rows | Figure shrinks to fit on one line; digits are never truncated or ellipsized. |

## Interaction Primitives

- Tap to act. All input by tapping: numpad, chips, presets. Typing only for optional note and new names.
- Swipe left on entry-row: delete.
- Horizontal swipe on Calendar and Overview to change week/month.
- Swipe down on sheets: dismiss.
- Haptics: light tick on Save and on chip selection.
- **Banned:** ads, badge counts, carousels, onboarding tutorials, confetti, mandatory fields beyond amount, typed shorthand entry, a step-by-step backfill wizard, an AI persona or character voice, guilt-trip copy, long default category lists, complex charts, push notifications in v1.

## Accessibility Floor

Behavioral. Visual contrast lives in `DESIGN.md.Colors`.

- Screen readers (TalkBack / VoiceOver): every control labeled with role and state. Amounts read with sign and currency ("chi 35.000 đồng"). Day-cells read date + "chưa ghi" or total. Toasts announced.
- Font scaling honored on every surface up to the largest OS setting; headline figures shrink to fit, rows grow in height rather than truncate.
- Tap targets ≥ `{spacing.tap-min}` (48dp / 44pt); day-cells meet it via 48dp hit areas on a Calendar grid with 8px side margins (fits 360dp phones).
- Income/expense never conveyed by color alone (sign + category label).
- Reduce Motion: sheets appear without slide; no chart animation.
- Focus order follows visual order; entry sheet focus starts on amount.

## Responsive & Platform

- **Android:** system back closes the top sheet, then pops the screen. Material-style bottom sheet behavior; biometric via BiometricPrompt.
- **iOS:** swipe-back gesture on pushed screens; sheets use native detents; Face ID / Touch ID.
- Edge-to-edge with safe-area insets; the add-button stays clear of the gesture bar.
- Small phones (≤ 360dp wide): category chip grid scrolls horizontally in two rows `[ASSUMPTION]`; numpad never shrinks below `{spacing.tap-min}` keys.

## Privacy & Trust

Product-specific: Trabit holds private financial data on-device.

- No financial data leaves the device (network scope: Foundation → Connectivity).
- Settings → "Dữ liệu của bạn" states plainly: data stays on this phone, there is no backup in v1, and losing the phone loses the data.

## Key Flows

Protagonist names are illustrative `[ASSUMPTION]`.

### Flow 1 — Sunday-night backfill (CAP-2, CAP-3)

*Minh, young professional, Sunday 20:00, a week behind.*

1. Minh opens Trabit; Home shows this month's figures.
2. Taps the Calendar tab. The week grid shows Monday, Wednesday, and Thursday marked empty; summary reads "3 ngày chưa ghi trong tuần này".
3. Taps Monday's empty day-cell. Entry sheet opens with Monday preset and sticky.
4. Types `35` + `000`, taps "Ăn uống", taps Lưu. Toast "Đã lưu"; the sheet closes, the Calendar is back in view, and Monday's cell now shows `35k`.
5. Taps the add-button: the sheet opens still on Monday (sticky). Logs two more Monday entries the same way.
6. Taps Wednesday's empty cell; date switches to Wednesday and becomes sticky. Repeats for Wednesday and Thursday.
7. **Climax:** the week grid has no empty markers left; Minh switches to Overview and sees the month's ranking updated; the whole backfill took under 5 minutes.

Failure path: Minh forgets the sticky date is still Thursday the next morning → the date resets to today when the app returns on a new calendar day, and the entry sheet's selected chip shows the active past date whenever it is not today.

### Flow 2 — Logging on the spot (CAP-1, CAP-6)

*Lan, student, at the canteen at lunch.*

1. Lan opens Trabit from the home screen.
2. Taps the add-button (tap 1). Entry sheet opens on today, wallet "Ví MoMo" (last used), numpad active.
3. Types `25000`.
4. Taps "Ăn uống" (tap 2).
5. Taps Lưu (tap 3).
6. **Climax:** back on Home, "Đã chi tháng này" ticks up by 25.000 ₫ and the entry tops today's group, in seconds and three taps (add-button → category → Save; amount keystrokes are not counted).

Failure path: the sticky date is still a past day from an earlier backfill → the selected chip in the entry sheet shows it; Lan taps "Hôm nay" (one extra tap) before saving.

Variant: the category does not exist → Lan taps "+ Mới", types "Học phí", picks Expense; the new category is saved, selected, and appears in future chip grids.

### Flow 3 — ATM withdrawal (CAP-4, CAP-5)

*Minh, just after taking cash from an ATM.*

1. Minh opens the Wallets tab: total plus Tiền mặt, Vietcombank, and Ví MoMo.
2. Taps "Chuyển tiền". Transfer sheet: From Vietcombank → To Tiền mặt, amount `2000000`, date chips as in the entry sheet.
3. Taps Lưu.
4. **Climax:** Vietcombank drops by 2.000.000 ₫, Tiền mặt rises by the same; the total and "Đã chi tháng này" are unchanged, with the helper line "Chuyển tiền không tính là chi tiêu."

Failure path: same wallet picked on both sides → Save stays disabled; the To field shows "Chọn ví khác".

### Flow 4 — Month check-in (CAP-7)

*Lan, last day of the month, allowance almost gone.*

1. On Home, Lan taps "Đã chi tháng này".
2. Overview opens on this month: in-out-bars (allowance in vs spending), then the ranking.
3. "Ăn uống" tops the ranking at 46%. Lan taps it.
4. Category entries lists every food entry, grouped by day.
5. **Climax:** Lan sees where the money went (the milk-tea run on Tuesdays) — the "see the big picture, adjust myself" moment.

Failure path: none beyond State Patterns.

Empty state: first month with no entries → "Chưa có khoản nào trong tháng này." with a link to the Entry sheet.

### Flow 5 — First open (CAP-4)

*Minh, just installed the app.*

1. Launch: language preselected from the device; currency VND preselected. Taps Tiếp.
2. Optional step: "Ví tiền mặt có bao nhiêu?" with numpad and start-date chip (default today). Enters `1500000`, taps Xong (or Bỏ qua).
3. **Climax:** Home opens with "Còn lại 1.500.000 ₫" and the empty-state "Ghi khoản đầu tiên". No account, no tutorial: the app is ready.

Failure path: none beyond State Patterns.

Variant: additional wallets are added later from the Wallets tab (Flow 9).

### Flow 6 — Voting for the next tracker (CAP-9)

*Lan, two weeks in.*

1. A one-time survey card appears at the bottom of Home: "Trabit nên theo dõi gì tiếp theo?"
2. Lan taps it → Vote surface: Gym · Thói quen · Giấc ngủ · Đọc sách · Ghi chú · Khác.
3. Picks "Thói quen". The note under the Gửi button reads "Chỉ gửi lựa chọn của bạn, ẩn danh."
4. Taps Gửi.
5. **Climax:** "Cảm ơn! Bạn đã chọn Thói quen." The card disappears from Home; Settings → Vote shows the choice.

Failure path: offline → "Chưa gửi được. Thử lại khi có mạng." with a retry button; nothing sends automatically.

### Flow 7 — (retired)

App lock was cut from v1 on 2026-11-30. Flow numbers are kept stable.

### Flow 8 — Fixing a past day (CAP-3)

*Lan, checking last week.*

1. Lan opens the Calendar tab, week view.
2. Taps Tuesday's cell, which shows `85k`. Day detail opens: two entries and the day total.
3. Sees the 60k milk tea was logged as "Mua sắm"; taps the row, changes the chip to "Ăn uống", taps Lưu.
4. Taps "+" on Day detail; the entry sheet opens preset to Tuesday; logs a forgotten 15k parking fee under "Đi lại".
5. **Climax:** Day detail total updates to `100k` and the Overview ranking moves the 60k to the right category.

Failure path: deleting the last entry of the day → see State Patterns, "Last entry of a day deleted".

### Flow 9 — Adding a bank wallet and a new income type (CAP-4, CAP-6)

*Minh, after getting a freelance payment.*

1. Wallets tab → "+ Thêm ví". wallet-form: name "Techcombank", type Ngân hàng, opening balance `4500000`, start date 01/11. Taps Lưu.
2. Taps the new wallet-card → Wallet detail shows the opening balance and no entries yet.
3. Settings → Danh mục → "+ Mới": "Freelance", type Thu, icon. Saves.
4. Logs `3000000` under "Freelance" to Techcombank.
5. **Climax:** Wallet detail shows 7.500.000 ₫; Overview's in-out-bars count the 3.000.000 ₫ on the income side, and "Đã chi tháng này" is unchanged.

Failure path: a transfer with only one wallet → see State Patterns, "Only one wallet".

## Inspiration & Anti-patterns

- **Lifted from bullet journal:** collections as the tracker model, the month grid you fill in, the "open task" signifier for empty days.
- **Lifted from Duolingo (tone only; for later reminders):** praise first, then nudge; easy to turn off.
- **Lifted from Copilot Money:** design clarity as a reason to stay.
- **Rejected — typed shorthand entry** (`50k cf chú chiến`): the founder never logs this way.
- **Rejected — weekly backfill wizard:** too heavy; the Calendar grid replaces it.
- **Rejected — date defaulting to today with no memory** (the founder's current app): replaced by sticky date.
- Other bans are listed under Interaction Primitives → Banned.

## Open Questions

- **Tab set and Settings entry point:** four tabs and a gear on Home are proposals to confirm.

### SPEC follow-ups

All applied to `SPEC.md` on 2026-11-30 (CAP-7 success, app-lock constraint, CAP-9 consented comment).
