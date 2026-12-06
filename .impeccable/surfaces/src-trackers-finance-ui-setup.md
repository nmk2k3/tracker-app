---
version: 1
slug: "src-trackers-finance-ui-setup"
primary_target: "src/trackers/finance/ui/setup"
related_targets: ["app/setup.tsx"]
---

## Scope

First-launch setup, both steps (`app/setup.tsx`, `src/trackers/finance/ui/setup/`). Visitor mode: operate. Code-led. Revision 2 (2026-12-05): the user found revision 1 too plain and formal and asked for a younger, friendlier, modern layout with icons or landmark imagery, fewer space-hungry cards, no denomination suggestions on step 2, and a compact amount + numpad without full-width slab buttons. References they supplied: a language picker of illustrated landmark tiles, and a currency UI with round flags and pill chips.

## Audience and task

A new user, often a student or young professional who quit another expense app, picks language and currency, then optionally enters how much cash is in their wallet, in under a minute and without a tutorial. Nothing persists until done or skip.

## Constraints

- Approved system change to the DESIGN.md notebook world: it gains a pen-sketch illustration style, round flag marks and a short motion grammar; palette, Inter and the dot-grid paper stay.
- Options come from data and scale: more languages add tiles (overflow goes to the existing picker sheet); more currencies add chips.
- Native platform behaviour: Android back, safe areas, 48dp targets, roles and states, font scale, Reduce Motion.
- Copy per `locales/CHECKLIST.md`; no emoji in copy (flags are drawn marks, not emoji).

## Direction contract

THESIS: Setup feels like opening a friend's notebook to its first page: a few doodled landmarks and flags to tap, then one number. Refuses the formal settings form and the oversized white card stack.

OWN-WORLD: Dot-grid paper ground; Inter; ink-primary lines. Illustrations are pen-and-ink line drawings (single ink stroke weight, slightly irregular hand) with one translucent colour wash inside the lines, drawn as SVG. Round flags as small circular marks with a hairline ring. Accent marks selection and the primary action; selection shows as an accent ring plus a small check badge.

STORY: The user sees their device language tile already ticked (Chùa Một Cột for Tiếng Việt, Big Ben for English) and VND pre-picked among flag chips, taps Next, types the cash amount on a light numpad and taps the round check, or skips.

FIRST VIEWPORT: Step 1: progress dots at top, a short friendly title, a two-column grid of compact language tiles (illustration above, endonym below, about 140dp tall), then a row of currency pill chips (round flag + code, selected filled ink), then a compact Next button (pill, not full-bleed slab) at the bottom right. Step 2: back icon top left, "Bỏ qua" small text top right, question title, the amount at display scale with a flag chip for the currency beside it and "tính từ hôm nay" under it, a borderless numpad (digits only, no key fills), and a 56dp round check button floating bottom right.

FORM: First page of a friend's notebook; revision of the dealt lead (position 7 of 7, count-the-cash) after user feedback. seed:a984505df25386b9. Signature move: the doodled landmark tiles, which draw in their ink stroke on first appearance (a pen-paced stroke-dash reveal, 550ms per sketch with strokes following one another, 60ms stagger between tiles, finishing by about 610ms, wash fading in from 55% of the draw; skipped under Reduce Motion) and pop a check badge on selection.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
