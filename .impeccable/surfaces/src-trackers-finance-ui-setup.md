---
version: 1
slug: "src-trackers-finance-ui-setup"
primary_target: "src/trackers/finance/ui/setup"
related_targets: ["app/setup.tsx"]
---

## Scope

First-launch setup, both steps (`app/setup.tsx`, `src/trackers/finance/ui/setup/`). Visitor mode: operate. Code-led.

## Audience and task

A new user, often a student or young professional who quit another expense app, sets language and currency, then optionally says how much cash is in their wallet, in under a minute and without a tutorial. Nothing persists until "Xong" or "Bỏ qua".

## Constraints

- Established world: the DESIGN.md notebook system (dot-grid paper, Inter, ink colors, accent). No new palette or type system; new tokens only when the world lacks a role.
- Selectors must scale to many languages and currencies later: options come from data tables, never hand-placed tiles.
- Native controls and behaviours: native sheet for pickers (one level deep), Android back, safe areas, 48dp targets, roles and states, Dynamic Type/font scale.
- Copy follows `locales/CHECKLIST.md`; drop "không bắt buộc" from step 2 (Skip already says it); never wrap the currency symbol onto its own line.

## Direction contract

THESIS: Setup is about the money in your hand, not a settings form. Refuses the category default: a stack of radio lists with a blue button.

OWN-WORLD: Dot-grid paper ground, ink-primary type, Inter with tabular figures; the accent marks only the selected state and the primary action. Value cards are surface-raised with a hairline border and radius md; currency symbols and language codes are set at amount-display scale as glyphs.

STORY: The user sees their device language and VND already chosen, changes either through a native list sheet if needed, then on step 2 counts the notes in their wallet by tapping denomination chips (and the numpad for the remainder), and finishes.

FIRST VIEWPORT: Step 1: small step counter "1/2" top right, welcome title, two stacked value cards (language: big code "VI" + native name; currency: big "₫" + "Việt Nam đồng · VND"), each with "Đổi ›"; helper line; full-width primary "Tiếp" docked at the bottom. Step 2: back at top left, "2/2" top right, question title, the amount centred at amount-display scale, "Tính từ: Hôm nay" chip, one horizontally scrolling row of denomination chips (+500k, +200k, +100k, +50k, +20k, +10k for VND), the numpad, then "Xong" with "Bỏ qua" beside it.

FORM: Count the cash in your wallet; position 7 of 7 on the ranked list (dealt lead). seed: a984505df25386b9. Signature move: denomination chips that add up the notes you are holding, with a brief tick on the amount as it grows.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
