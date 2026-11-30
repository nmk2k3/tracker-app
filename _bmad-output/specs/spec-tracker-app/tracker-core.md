# Tracker Core

Internal model behind CAP-8. v1 shows only the finance tracker. The core below must already support later trackers without a rewrite.

## Data primitives

Every tracker is built on exactly one primitive.

| Primitive | Examples |
|---|---|
| Amount | money (finance tracker, v1) |
| Duration | sleep, study, gaming |
| Countable event | anything counted |
| Yes/no with streak | exercise, reading |
| Nested structured log | gym session → exercise → set → reps/kg |

## Trackers

- A tracker is one primitive plus a name and settings, following the bullet-journal "collections" model. Trackers are user-defined.

## Goals

- A Goal is a ceiling or a floor over a period: a day, a week or a month.
- A budget is a Goal on the money tracker. "Gaming ≤ 10h/week" and "Sleep ≥ 7h/day" use the same mechanism.

## Shared services (inherited by every tracker)

- Goals, with a progress bar and a friendly warning at 80%.
- Spike detection, with drill-down to the source entries.
- A privacy/share flag on each tracker. Finance is private and is never shared or ranked.
- Simple context tags, such as `#friends`. Context is a tag, not a separate tracker.

## Plan vs done

- Plans and logged entries are separate states. Plans live in notes. Only logged entries count towards progress or streaks.

## Storage

- Data is stored locally and offline-first. The app opens in < 1s. Any later sync runs in the background.
