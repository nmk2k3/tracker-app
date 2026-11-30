# Deferred Scope

Not in v1. The core (`tracker-core.md`) must not block any of these.

## SHOULD (next, in rough priority)

1. Goals and budgets
2. Recurring transactions and bill reminders
3. Learning from category corrections
4. Balance reconciliation
5. Spike detection with drill-down
6. Context tags
7. End-of-month forecast
8. User-set reminders: at most 1 per day, friendly tone
9. Weekly summary that opens with achievements
10. AI spending review, once weeks of data exist

## COULD

- In-app lock (device biometric/passcode gate and app-switcher privacy cover); cut from v1 by the founder on 2026-11-30
- Local backup and CSV export/import
- Receipt photo
- Estimated entries
- No-spend-day streak
- Pay-yourself-first
- JARS allocation
- Budget rollover
- One-tap question cards
- Home-screen widget
- UI personalisation

The in-app tracker survey moved into v1 as CAP-9.

## LATER (chosen by in-app survey)

- **Gym log:** free-text exercise names that the app remembers, and sets logged as kg × reps × sets, with PR detection.
- **Habits:** streaks and a bullet-journal month grid, with streak freeze.
- **Sleep:** one-tap sleep and wake buttons.
- **Reading:** a yes/no tick, with pages optional.
- **Notes:** plans with a plan-versus-done comparison and migration of unfinished items.
- Cross-tracker correlations, such as "weeks with 15h+ gaming → an hour less sleep".
- A sleep-aware light-workout suggestion.
- A shareable weekly summary card.
- A free-tier tracker limit, Habitify style.

## WON'T (for now): social features

- Friend leaderboards for streaks and lifting volume. Finance is always excluded.
- Group challenges.
- Shared or couple wallets, and trip bill-splitting.
- Community templates, such as "Student" or "30 days without milk tea".

## Long-term direction (2–3 years)

- A personal notebook for life data. Every tracker is quick to log, forgiving of gaps and honest about the numbers.
- Plans linked to what actually got done. Friend groups compete on streaks while finance stays private.
- Freemium model: core tracking is free forever. Premium covers AI insights, cloud sync and advanced trackers, sold as yearly or lifetime plans.

## Post-launch decisions

- **Catch-up pain:** the cause stays unvalidated and is learned from post-launch feedback.
- **After a spike alert:** the user drills down to the source entries and can set a Goal on that category. The detailed design comes when spike detection ships.
- **Premium trigger:** Premium starts only after the founder-adoption signal is met. It covers only new features that cost money to run, such as cloud sync and AI, and never existing free core features.

## Target segments

- **Now:** the founder.
- **At launch:** people who tried expense apps and drifted away, such as students and young professionals.
- **Most promising later:** students, whose money arrives on an allowance or scholarship cycle rather than a monthly salary.
