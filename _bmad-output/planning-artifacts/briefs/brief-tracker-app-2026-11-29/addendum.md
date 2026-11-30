---
title: "Addendum: Trabit Product Brief"
created: 2026-11-29
updated: 2026-11-29
---

# Addendum: Trabit Product Brief

This addendum keeps detail that belongs in the PRD and architecture documents rather than in the brief. The full brainstorm record lives in `_bmad-output/brainstorming/brainstorm-tracker-app-extensible-2026-11-29/` (`brainstorm-intent.md` and `.memlog.md`).

## Architecture intent: the tracker core (for bmad-architecture)

### Data primitives

In the tracker core, every tracker is built from one of five data primitives:

| Primitive | Examples |
|---|---|
| Amount | money |
| Duration | sleep, study, gaming |
| Countable event | anything counted |
| Yes/no with streak | exercise, reading |
| Nested structured log | gym session → exercise → set → reps/kg |

### Trackers, goals and shared services

- **User-defined trackers.** Trackers follow the bullet-journal "collections" model: a tracker is one primitive plus a name and settings.
- **Goals.** A Goal is a ceiling or floor over a period (day, week or month). A budget is simply a Goal on the money tracker. "Gaming ≤ 10h/week" and "Sleep ≥ 7h/day" are the same mechanism.
- **Shared services.** Every tracker inherits these:
  - goals with a progress bar and a friendly warning at 80%
  - spike detection with drill-down to the source entries
  - privacy controls: a per-tracker privacy/share flag (finance is private by default and never shared or ranked)
  - simple context tags, such as `#friends`
- **Storage.** Data is stored locally (offline-first). The app should open in under 1 second; any sync added later runs in the background.
- **Plan versus done.** Plans and logged entries are separate states. Plans live in notes, and only logged entries count towards progress or streaks.

### Finance tracker rules

- **Wallets:** each wallet keeps its own balance, and the wallets roll up into a total.
- **Transfers:** a transfer between wallets is not an expense.
- **Income or expense:** inferred from the entry's category.
- **Reconciliation:** the user enters the real balance, the app shows the difference, and the user can log it as an "unknown" entry.
- **Estimated entries:** entries can be marked as estimated.
- **Opening balance:** when starting, the user can set a start date and an opening balance.

## Full deferred scope

### COULD

- local backup and CSV export/import
- receipt photo
- estimated entries
- no-spend-day streak
- pay-yourself-first
- JARS allocation
- budget rollover
- one-tap question cards
- home-screen widget
- UI personalisation

The in-app feature survey has moved into v1 MUST.

### LATER (chosen by survey)

- **Gym log:** free-text exercise names that the app remembers; sets recorded as kg × reps × sets, with PR detection
- **Habits:** streaks and a bullet-journal month grid, with streak freeze
- **Sleep:** one-tap sleep and wake buttons
- **Reading:** a yes/no tick, with pages optional
- **Notes:** plans with a plan-versus-done comparison and migration of unfinished items
- **Cross-tracker correlations**
- **Sleep-aware light-workout suggestion**
- **Shareable weekly summary card**
- **Free-tier tracker limit:** Habitify style

### WON'T (for now): social features

- friend leaderboards for streaks and lifting volume, with finance excluded
- group challenges
- shared or couple wallets and trip bill-splitting
- community templates, such as "Student" or "30 days without milk tea"

## Rejected alternatives and why

| Rejected | Why |
|---|---|
| Typed shorthand as the primary input (for example, `50k cf` or `bench 60x8x3`) | The founder never logs this way, and typing feels inconvenient. Input is by tapping. |
| A weekly backfill wizard that steps through each day | Too heavy. The week/month backfill grid replaces it. |
| Reading bank notifications or SMS | Privacy and legal concerns. iOS forbids reading other apps' notifications, and Google Play restricts the SMS permission. |
| An AI persona or character voice | Not wanted. The friendly tone lives in notification copy only. |
| Plan checkboxes in notes counting as done | A plan is not the same as a completed action. |
| "Meeting friends" as its own tracker | It is context, so it is a tag. |
| Handwriting fonts | They are hard to read. Keep the notebook feel through layout instead. |
| "Forgiving logging" as the lead marketing message | Too generic. Competitors already allow past dates and balance adjustment. |

## Market and monetization research (indicative, November 2026)

Prices and feature lists come from app stores and reviews, and they may have changed since.

### Vietnam

- **MISA Money Keeper:** about 149k VND/year or about 699k VND for a lifetime plan. It also sells add-ons, such as bank balance alerts and themes.
- **Money Lover:** about 599k VND for a lifetime plan. Its linked bank wallet costs about 349k VND/year. Premium unlocks multiple wallets, detailed budgets and export.
- **User backlash:** users complained when Money Lover moved Budget into Premium.

### International

| App | Price |
|---|---|
| YNAB | about $109/year |
| Monarch | about $100–200/year |
| Copilot | about $95–119/year |

- All three use pure subscriptions with no ads.
- AI assistants increasingly sit behind the paywall.
- Freemium conversion is an estimated 3–8%.

### What users pay for

The leading reason is bank sync, though it is often unreliable. Other paid features:

- multiple wallets
- detailed budgets
- shared wallets
- export
- receipt photos
- multi-device sync
- no ads
- AI
- forecasting
- recurring bills
- net worth tracking

### What users value most

Users rank a clean, easy UI above price, followed by automatic logging and goal tools. Copilot is praised for its design and for AI that learns from category corrections.

### Habit apps

Habitify's free tier allows 3 habits. Premium removes the limit and adds deep stats and health integrations, with a lifetime plan available.

### Alternative business model

Banks and e-wallets such as MoMo and Timo offer free expense tracking to funnel users towards their financial products. A small app cannot match them on price.
