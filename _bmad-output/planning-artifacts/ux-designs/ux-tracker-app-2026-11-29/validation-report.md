# Validation Report — tracker-app (Trabit)

- **DESIGN.md:** `/home/tracker-app/_bmad-output/planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/DESIGN.md`
- **EXPERIENCE.md:** `/home/tracker-app/_bmad-output/planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/EXPERIENCE.md`
- **Run at:** 2026-11-30T00:01

## Overall verdict

The pair is a lean, well-shaped fast-path draft. Every `{token}` reference resolves, light/dark hex pairs are complete, sections follow canonical order, and eight of nine capabilities have a Key Flow with a climax. It is not yet a clean contract. The "Money left" definition conflicts with the CAP-7 success criterion and with DESIGN's own label. Several CAP-4/CAP-6 editing surfaces (wallet form, category editor, inline date picker, PIN setup, confirm dialog) have no component spec. A few states that affect correctness or data are also undefined: archived wallets in totals, a forgotten PIN, and decimal input for non-VND currencies. Each of these forces story-dev to invent behavior.

Resolution: both user-owned high findings were decided on 2026-11-29 (no app-specific PIN; app lock uses device authentication only. Currencies with minor units get a decimal key). The other high, medium and low findings were fixed in DESIGN.md and EXPERIENCE.md on 2026-11-30, including two new flows (Day detail; wallet and category setup), a glossary, archive rules, nine new component specs and linked mockups. The only finding left open is the optional low-severity bloat trim. Two SPEC follow-ups (CAP-7 wording, app-lock wording) are listed under Open Questions in EXPERIENCE.md.

## Category verdicts

- Flow coverage — adequate
- Token completeness — adequate
- Component coverage — thin
- State coverage — thin
- Visual reference coverage — adequate
- Bloat & overspecification — strong
- Inheritance discipline — adequate
- Shape fit — strong

## Findings by severity

### Critical (0)

None.

### High (5)

**[Component coverage]** — Components needed for CAP-2/CAP-4/CAP-6 and app lock have no visual or behavioral spec: **wallet form** (name, type, opening balance, start date; Flow 5 note, Wallet detail edit).
Components needed for CAP-2/CAP-4/CAP-6 and app lock have no visual or behavioral spec: **wallet form** (name, type, opening balance, start date; Flow 5 note, Wallet detail edit). Wallet "type" values and icons are not enumerated. **category editor** (name, income/expense type, icon picker; "+ Mới" inline and Categories surface). **inline month picker** behind the "Lịch" chip. **confirm dialog** ("Bỏ khoản này?", archive wallet). **note field**. **PIN setup/entry dots**. **Settings rows and toggles**. **first-launch step screens** (language/currency picker). **week/month view toggle** on Calendar (CAP-3 says "week or month"; no default and no toggle is specified).
Fix: Add rows to both Components tables for each, or declare which ones inherit native platform controls (confirm dialog, toggles, pickers) in Foundation §UI system.
Status: Resolved in the spines on 2026-11-30.

**[State coverage]** — "Money left" conflicts with its sources and with DESIGN.
"Money left" conflicts with its sources and with DESIGN. EXPERIENCE defines it as the sum of all wallet balances (line 68; user-confirmed, memlog line 17). CAP-7's success criterion says "home figures … match the sum of the month's entries, excluding transfers". DESIGN labels the figure "Còn lại tháng này" ("left this month", line 244).
Fix: Change the DESIGN label to "Còn lại" / "Money left" without "this month". Record the interpretation as a resolved deviation and propose a SPEC CAP-7 wording update so test-design doesn't fail it.
Status: Resolved in the spines on 2026-11-30.

**[State coverage]** — Archived wallets are undefined in the math.
Archived wallets are undefined in the math. It is not stated whether an archived wallet with a non-zero balance counts toward the Wallets total and "Money left" (CAP-4 success: total = sum of wallet balances), or where archived wallets can be viewed or restored (line 105).
Fix: Add a State Patterns row covering archived wallet inclusion in totals, visibility (collapsed "Đã lưu trữ" section in Wallets) and unarchive. Do the same for archived categories (still shown in historic ranking and Category entries; "Khác" cannot be archived).
Status: Resolved in the spines on 2026-11-30.

**[State coverage]** — A forgotten PIN is unspecified.
A forgotten PIN is unspecified. There is no backup in v1, and biometric may be unavailable or not enrolled, so a forgotten PIN either locks the user out of all data or needs a defined reset.
Fix: Decide and state the rule, for example "reset requires device biometric/passcode; otherwise clearing app data is the only path". Cover the "biometric not enrolled / permission denied" state as well.
Status: Resolved in the spines on 2026-11-30.

**[State coverage]** — The numpad has no decimal key, and amount formatting covers only VND (DESIGN lines 217, 251), yet the user picks any app-wide currency at first launch (SPEC Assumptions).
The numpad has no decimal key, and amount formatting covers only VND (DESIGN lines 217, 251), yet the user picks any app-wide currency at first launch (SPEC Assumptions). USD/EUR users cannot enter cents.
Fix: Show a decimal key when the chosen currency has minor units, or restrict v1 currencies to zero-decimal ones. Add the formatting rule per currency.
Status: Resolved in the spines on 2026-11-30.

### Medium (12)

**[Flow coverage]** — The IA claims "Every surface is reached by at least one Key Flow below" (EXPERIENCE.md §Information Architecture, line 46), but **Day detail**, **Wallet detail** and **Categories** appear in no flow.
The IA claims "Every surface is reached by at least one Key Flow below" (EXPERIENCE.md §Information Architecture, line 46), but **Day detail**, **Wallet detail** and **Categories** appear in no flow. CAP-6 "add their own" is shown only as inline "+ Mới". Its success clause, "counted on the correct side of the overview", is never demonstrated.
Fix: Add a short flow, or extend Flow 4/5, that covers Day detail (Calendar → filled cell), Wallet detail (add wallet with opening balance and start date) and Categories (rename/archive, income-typed category showing up in in-out-bars). Otherwise drop the claim.
Status: Resolved in the spines on 2026-11-30.

**[Flow coverage]** — Flow 1 uses the category "Cà phê" (line 166), which is not one of the confirmed defaults (Ăn uống, Đi lại, Mua sắm, Hóa đơn, Giải trí, Lương / Thu nhập, Khác; memlog line 19).
Flow 1 uses the category "Cà phê" (line 166), which is not one of the confirmed defaults (Ăn uống, Đi lại, Mua sắm, Hóa đơn, Giải trí, Lương / Thu nhập, Khác; memlog line 19). Flow 1's climax also has Minh see "the week's spending ranked" in Overview (line 169), but Overview is month-only (IA line 35, month-switcher).
Fix: Use "Ăn uống". Either rephrase the climax as the month ranking or specify a week scope for Overview.
Status: Resolved in the spines on 2026-11-30.

**[Token completeness]** — Component token mappings and prose reference only light tokens.
Component token mappings and prose reference only light tokens. None of the 16 `-dark` tokens is referenced anywhere, so the light→dark mapping rule is implicit.
Fix: State once in §Colors that every `{colors.X}` resolves to `{colors.X-dark}` in dark mode. Note the exceptions: toast inverts (fill `ink-primary-dark`, undo `accent`), and the shadow is none in dark.
Status: Resolved in the spines on 2026-11-30.

**[Token completeness]** — The frontmatter `components` lists 15 entries, but the Components table specifies 23.
The frontmatter `components` lists 15 entries, but the Components table specifies 23. Missing from frontmatter: day-group-header, transfer-sheet, date-banner, wallet-selector, month-switcher, ranking-row (frontmatter has `ranking-bar`), trend-chart, empty-state, toast.
Fix: Add frontmatter entries (at least fill, text and typography refs) so token extraction is complete. Name the ranking entry `ranking-row`, with the bar as a sub-key.
Status: Resolved in the spines on 2026-11-30.

**[Component coverage]** — The danger color contradicts behavior.
The danger color contradicts behavior. DESIGN §Colors reserves `danger` for "delete entry, delete wallet" confirmations (line 197). EXPERIENCE says entry delete has no confirm dialog (undo toast) and wallets with entries are archived, not deleted (lines 69, 105).
Fix: Align. For example, danger applies to the Delete action in edit mode and to deleting an empty wallet.
Status: Resolved in the spines on 2026-11-30.

**[Component coverage]** — survey-card has two roles.
survey-card has two roles. In DESIGN it is the voting form (radio rows plus submit, line 263). In EXPERIENCE and Flow 6 it is a Home teaser that opens the Vote surface (lines 42, 213–214).
Fix: Split into `survey-card` (Home teaser, with dismiss) and a `vote-form`, or make the card the form and drop the Vote navigation.
Status: Resolved in the spines on 2026-11-30.

**[Component coverage]** — The day-cell hit area cannot meet `{spacing.tap-min}` on a 360dp phone: 7 × 48 = 336dp, against 328dp available after 2 × 16 margins.
The day-cell hit area cannot meet `{spacing.tap-min}` on a 360dp phone: 7 × 48 = 336dp, against 328dp available after 2 × 16 margins. Accessibility Floor says the hit area meets it (line 126).
Fix: Allow reduced margins on the Calendar grid, or accept 44dp/46dp with spacing, and state the rule.
Status: Resolved in the spines on 2026-11-30.

**[Component coverage]** — No icon family is named, although category icons, wallet type icons, the tab-bar and the gear all depend on one.
No icon family is named, although category icons, wallet type icons, the tab-bar and the gear all depend on one.
Fix: Name the icon set (or `[ASSUMPTION]` one) in DESIGN §Brand & Style or §Components.
Status: Resolved in the spines on 2026-11-30.

**[State coverage]** — Transfers are shown as entry-rows, but tapping one (edit → which sheet?) and swipe-deleting one are not specified.
Transfers are shown as entry-rows, but tapping one (edit → which sheet?) and swipe-deleting one are not specified.
Fix: Specify in entry-row that tapping a transfer opens transfer-sheet in edit mode and that delete uses the same undo toast.
Status: Resolved in the spines on 2026-11-30.

**[State coverage]** — Transfer with only one wallet: the default after Flow 5 is a single "Cash" wallet, and the state of "Chuyển tiền" is undefined.
Transfer with only one wallet: the default after Flow 5 is a single "Cash" wallet, and the state of "Chuyển tiền" is undefined.
Fix: Disable the button with a hint, or route to add-wallet.
Status: Resolved in the spines on 2026-11-30.

**[State coverage]** — No local write-failure state (Save fails, storage full).
No local write-failure state (Save fails, storage full).
Fix: Add one State Patterns row: keep the sheet open, show inline message, no data loss.
Status: Resolved in the spines on 2026-11-30.

**[Inheritance discipline]** — Key terms drift: "Money left" / "Còn lại" (EXPERIENCE line 60) vs "Còn lại tháng này" (DESIGN line 244).
Key terms drift: "Money left" / "Còn lại" (EXPERIENCE line 60) vs "Còn lại tháng này" (DESIGN line 244). `ranking-bar` (frontmatter) vs `ranking-row` (tables). The "Cà phê" category is not in the defaults.
Fix: Add a short shared glossary (Money left, Money spent, Wallet, Transfer, Category, Sticky date, Empty day) to EXPERIENCE and use identical labels in DESIGN.
Status: Resolved in the spines on 2026-11-30.

### Low (7)

**[Flow coverage]** — CAP-8 has no flow and no explicit "no UX surface" note.
CAP-8 has no flow and no explicit "no UX surface" note. Foundation §Extensibility covers it only partly.
Fix: Add one line in Foundation: "CAP-8 is internal; v1 has no UI for it."
Status: Resolved in the spines on 2026-11-30.

**[Flow coverage]** — Flow 2 and Flow 7 have no failure path.
Flow 2 and Flow 7 have no failure path. Applicable cases are Flow 7 (biometric fails or PIN forgotten) and Flow 2 (sticky date is still a past day when Lan logs).
Fix: Add one-line failure paths that point to the State Patterns rows.
Status: Resolved in the spines on 2026-11-30.

**[Token completeness]** — `focus-ring` / `focus-ring-dark` are defined, but no component spec says how focus renders (width, offset).
`focus-ring` / `focus-ring-dark` are defined, but no component spec says how focus renders (width, offset). The shadow is a literal (`0 2px 12px rgba(...)`), not a token.
Fix: Add a `focus` note to the interactive components, or a one-line global focus rule, and optionally an `elevation` token.
Status: Resolved in the spines on 2026-11-30.

**[State coverage]** — Vote card dismissal (can the user close it without voting?) and deleting the last entry inside Day detail are not covered.
Vote card dismissal (can the user close it without voting?) and deleting the last entry inside Day detail are not covered.
Fix: One line each.
Status: Resolved in the spines on 2026-11-30.

**[Visual reference coverage]** — No visual references are linked yet, and the "spines win on conflict" statement is absent.
No visual references are linked yet, and the "spines win on conflict" statement is absent.
Fix: When the mocks land, link each one inline at its IA/Components section, naming what it illustrates, and add the spines-win line once (see the example at experience-example-mobile.md line 28).
Status: Resolved in the spines on 2026-11-30.

**[Bloat & overspecification]** — A few literals sit where tokens exist or are trivial: the 24px category icon, the 1.5px today ring, the literal shadow.
A few literals sit where tokens exist or are trivial: the 24px category icon, the 1.5px today ring, the literal shadow. "Lifted from Duolingo (tone only, later)" ties to deferred notifications, not to a v1 decision.
Fix: Optional. Tokenize or trim.
Status: Open (optional trim; not applied).

**[Inheritance discipline]** — The memlog lists `brainstorm.html` and the SPEC companions (rejected-alternatives, tracker-core, finance-rules) as sources.
The memlog lists `brainstorm.html` and the SPEC companions (rejected-alternatives, tracker-core, finance-rules) as sources. Neither spine lists them, although EXPERIENCE draws on rejected-alternatives.
Fix: Add them to `sources:`, or note that the companions are inherited through SPEC.md.
Status: Resolved in the spines on 2026-11-30.

## Reviewer files

- `review-rubric.md`
