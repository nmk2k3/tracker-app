---
title: "Product Brief: Trabit"
status: final
created: 2026-11-29
updated: 2026-11-30
---

# Product Brief: Trabit

## Executive Summary

Trabit is a mobile app for tracking personal life data. Version 1 (v1) is a fast, simple income-and-expense tracker built on a generic tracker core, so later versions can add gym logs, habits, sleep and reading without a rewrite. The long-term goal is one app that replaces the separate spending, gym and habit apps people use today.

It is a solo, self-funded project with no deadline. The founder builds it for personal use first, then publishes it on the app store for anyone to download. v1 claims no technical moat: it competes on execution, and the multi-tracker roadmap is what eventually sets it apart (see *What Makes This Different*).

## The Problem

Almost everyone around the founder says money "just disappears" by the end of the month: students, young professionals and older adults alike. Many have tried an expense app. For some it works, and for many it does not.

Existing apps assume a disciplined user who logs every expense, completely, on the day it happens. Real life is irregular. The likely failure chain is:

1. **Forget** to log a few expenses.
2. **Fall behind.** Catching up feels like a chore.
3. **Numbers drift.** The app's balance no longer matches the wallet.
4. **Trust breaks**, and the user quits.

Quitting brings the original problem back: no picture of where the money went, and no early signal that a category is spiking.

The founder lives this pattern. They log in batches every weekend or two. In their current app the date defaults to *today*, which makes backfilling awkward, and they use separate apps for spending and for the gym.

> **Evidence status:** the founder's own experience is first-hand. The failure chain above is the founder's hypothesis about other people and has not been validated. Validation will come from real user feedback after launch, not from interviews before it.

## The Solution

A finance tracker that respects how people actually log:

- **Fast entry.** Each entry takes ≤ 3 taps: amount, category, done. Only the amount is required. Income or expense is inferred from the category.
- **Painless backfill.** Quick date chips (Today / Yesterday / Day before / calendar), a date that stays "sticky" across consecutive entries, and a week/month grid that shows empty days. Tapping an empty day logs an entry on that date.
- **Multiple wallets.** Cash, each bank account and each e-wallet have their own balance and roll up into a total. Moving money between wallets (an ATM withdrawal, an e-wallet top-up) does not count as spending.
- **An honest overview.** The home screen shows money left and money spent this month. One tap opens simple charts, a ranking of spending categories, and the month's income versus spending.
- **Offline-first.** The app opens instantly, needs no signup and shows no ads.

In v1 the user sees only finance, but the tracker core underneath is generic: data primitives, user-defined trackers, and a shared "Goal" mechanism. Budgets, spike detection and privacy controls are built once and reused when the next tracker arrives.

## What Makes This Different

An honest assessment:

- **v1 alone has no strong moat.** Money Lover, MISA Money Keeper and others already offer multiple wallets, past-date entries and balance adjustment, and many are free. A simple finance app wins only through **execution**: noticeably faster entry, a clean notebook-style look with readable type, no ads, and a free core that never moves behind a paywall. Vietnamese users reacted badly when Money Lover moved Budget into Premium.
- **The real differentiator is the roadmap.** Most apps track one thing. Trabit is built from day one so that gym, habits, sleep and reading become additional trackers on the same tracker core. Each new tracker inherits goals, streaks, spike detection and privacy controls. This only becomes visible after v1.
- **Survey-driven expansion.** An in-app vote decides which tracker comes next. That vote is both the roadmap and the market research.

## Who This Serves

- **Now:** the founder. A busy person who logs in weekend batches, currently juggles separate apps, and wants to see where the money goes so they can correct course.
- **At launch:** people who tried expense apps and drifted away, such as students and young professionals.
- **Most promising future segment:** students. Their money arrives on an allowance or scholarship cycle, not a monthly salary.
- **Design guardrail:** do not over-fit to the founder's batch habit. Daily loggers must be first-class too.

## Success Criteria

- **Founder adoption:** the founder uses Trabit as their only expense app for 3 consecutive months and has retired the old app.
- **Speed:** a typical entry takes ≤ 3 taps, and a week of backfill takes under 5 minutes.
- **Launch:** published on the store with a privacy policy that covers financial data.
- **Early retention signal:** a meaningful share of early users are still logging after 4 weeks. The target will be set after launch.
- **Roadmap signal:** the in-app survey produces a clear winner for the second tracker.

## Scope

**In, v1 (MUST):**
- The tracker core (internal)
- The finance tracker: income/expense entry in ≤ 3 taps, quick date chips and sticky date
- Multiple wallets and transfers between them
- ~6 default categories that users can extend
- A monthly overview with a spending ranking and simple charts
- The week/month backfill grid
- Offline-first, no signup, no ads. No financial, usage, analytics or crash data leaves the device.
- An in-app survey where users vote for the next tracker. The vote is anonymous, is sent only when the user submits it, and is the only network use in v1. Under "Other" the user may add a short comment, sent only if they tick a consent box on that submission.
- One currency for the whole app; UI in Vietnamese and English
- Android and iOS, which for a solo developer points to a cross-platform approach (the specific technology is decided in the architecture step)

**Next (SHOULD), in rough priority:**
- Goals/budgets
- Recurring transactions and bill reminders
- Learning from category corrections
- Balance reconciliation
- Spike detection with drill-down
- Context tags
- An end-of-month forecast
- User-set reminders (max 1/day, friendly tone)
- A weekly summary that opens with achievements
- AI spending review, once weeks of data exist

**Explicitly out of v1:**
- Non-finance trackers (gym, habits, sleep, reading, notes), which come later and are chosen by survey
- Bank sync and reading bank notifications/SMS (rejected for privacy reasons)
- Typed shorthand entry
- Social features: leaderboards, shared wallets, community templates
- A web version
- Paid tiers

Backup and CSV export are deliberately only COULD for v1. The accepted risk is that losing the phone means losing the data.

## Vision

If v1 earns a place as someone's everyday money app, Trabit grows into a personal notebook for life data. Spending, workouts, habits, sleep and reading all live in one place. Each part works the same way: quick to log, forgiving of gaps, honest about the numbers. Users decide which part comes next.

In 2–3 years it could:
- Link plans to what actually got done.
- Spot patterns across trackers ("weeks with 15h+ gaming → an hour less sleep").
- Support friend groups who compete on streaks while their finances stay private.

It would follow a freemium model: core tracking free forever, with Premium for AI insights, cloud sync and advanced trackers, sold on yearly or lifetime plans.

## Resolved Questions

- **Product name:** "Trabit" appears to be available. Confirm store availability and trademark conflicts when the store listings are created.
- **The catch-up pain:** still unvalidated. It will be learned from post-launch feedback.
- **After a spike alert:** the user drills down to the source entries and can set a Goal on that category.
- **Backup:** losing data is accepted for public users too, for now.
- **Monetization trigger:** Premium starts only after the founder-adoption signal is met. It covers only new features that cost money to run, such as cloud sync and AI, and never the free core.
