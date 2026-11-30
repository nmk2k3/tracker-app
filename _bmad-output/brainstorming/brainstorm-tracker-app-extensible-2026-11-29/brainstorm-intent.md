# Brainstorm Intent: Extensible Tracker App

Source: brainstorming session 2026-11-29 (`.memlog.md`). Status: complete. Input for bmad-product-brief / bmad-prd.

## 1. Product intent
- **One line:** A fast, simple mobile money tracker built on a generic tracker core, which later grows into one app that replaces several separate tracking apps (expenses, gym, habits).
- **Real job-to-be-done:** Not "avoid surprises". The job is to **see the big picture of my money and correct my own behaviour** (a feeling of control): income vs spend per month, biggest and smallest spend categories, categories that are spiking.
- **Core value:** consolidation. One app instead of separate expense, gym and habit apps, all on the same data model.
- **Main difference from other expense apps:** it accepts imperfect data. Batch backfill, balance reconciliation and estimated entries together give believable totals even when logging is late or incomplete.

## 2. Users
- **Primary user now:** the owner (personal use first).
  - Uses one app for expenses and another for the gym today.
  - Logs in **batches**: usually at the weekend, every 2 weeks when busy. Backfilling past dates is the normal behaviour, not an edge case.
  - Has never used typed shorthand syntax. Typing free-form notes feels inconvenient, and so does logging sleep or reading by hand.
  - Current expense-app flow: income/expense → category → amount → date (4 steps). Main pain: the date defaults to today, so backfilling is awkward.
  - Real labels the user writes: coffee at a regular spot, shopping, transfers to named people, salary, AI subscriptions.
- **Future market:** **students** are the most promising segment, and no segment is ruled out.
  - Student angle: money arrives on the cycle of parental allowance or scholarships, not a monthly salary ("will this last until the next transfer?"). A "Student" template is possible (cash + e-wallet, food/rent/tuition categories, study hours, gym streak).
- **Design constraint:** don't over-fit to the owner's batch habit. Future users may log every day, so both modes must be first-class.

## 3. Product strategy
- **v1 = a finance-first expense/income tracker** that is quick to enter and easy to backfill, built on a **generic tracker core**. Gym and habits are later added as new trackers, without rewriting the core.
- **Later trackers** (gym, habits/streaks, sleep, reading, notes/plan-vs-done, study, gaming time) are picked by an **in-app feature survey/vote**. The survey is both the roadmap and a market-research channel.
- **Known risk:** a finance-only v1 competes with many free expense apps. It has to stand out through fast entry, batch backfill, tolerance of imperfect data, and the visible multi-tracker roadmap.

## 4. Architecture intent
- **Data primitives.** Every tracker is one of:
  1. Amount (money)
  2. Duration (sleep, study, gaming)
  3. Countable event
  4. Yes/no + streak (exercise, reading)
  5. Nested structured log (gym: session → exercise → set → reps/kg)
- **User-creatable trackers** follow the bullet-journal "collections" model: a new tracker = pick a primitive + give it a name.
- **Generic Goal** = ceiling or floor + period (day/week/month). A **budget is just a Goal on the money tracker.** The same mechanism covers "Food ≤ 3M/month", "Gaming ≤ 10h/week", "Sleep ≥ 7h/day" and "Savings ≥ 5M/month". Goals must be flexible, not one fixed budgeting style.
- **Shared services every tracker inherits automatically:**
  - Goals: progress bar plus a friendly warning (e.g. at 80%)
  - Spike detection, with drill-down to the entries that caused the spike
  - Per-tracker privacy/share flag (finance is private by default and never shared or ranked)
  - Simple context tags (e.g. #friends). Context is a tag, not a separate tracker ("meeting friends" was deliberately not made a tracker)
- **Data rules:**
  - Offline-first with local storage. The app opens in under 1 second and sync runs in the background.
  - Plan (notes) and Done (logged entries) are separate states. Ticking a plan never counts as doing it.
- **Finance specifics:**
  - Multiple wallets (cash, each bank account, e-wallets), each with its own balance plus a total.
  - Transfers between wallets are not spending.
  - Income vs expense is inferred from the category (no separate step).

## 5. Design principles
- **≤ 3 taps per entry.** Input is by tapping (presets, category chips, number pad), not by typing.
- **Don't force one logging rhythm.** Instant entry (+ button) and batch entry (week/month grid) are both first-class. The user sets reminder frequency.
- **Backfill-friendly:**
  - Quick date chips: Today / Yesterday / Day before / calendar
  - The date stays "sticky" across consecutive entries
  - Week/month grid shows empty days and lets the user tap a cell to log on that date
- Offline-first, **no forced signup** (an account only for sync/sharing), **no ads**.
- **~6 default categories**, which the user can extend. **Only the amount is required**; every other field is optional.
- **Simple charts only** (2–3 easy-to-read types). The home screen shows a few headline numbers (money left, money spent), and tapping one opens the detail.
- **Notifications:** at most 1 per day by default. Friendly and playful in a Duolingo style: praise first, then remind, easy to turn off, no guilt-tripping. **No AI persona or character voice.**
- **Look and feel:** a clean notebook/bullet-journal feel (dot grid). **Fonts must be readable, so no handwriting fonts.** Consistent design and dark mode.
- **Onboarding:** no long tutorial, learn by using. Optional start date + opening balance.
- **Tolerate imperfect data.** Reconciliation, "unknown" entries and estimated entries keep totals honest.
- **Give a reason to reopen.** Each visit shows something new (an insight or goal progress).
- **Monetization rule:** core tracking stays free forever, and a feature that was once free is never locked behind a paywall later.

## 6. Scope (MoSCoW, final)
Based on the final user decisions: v1 is finance-first, and non-finance trackers are deferred to LATER.

**MUST (v1)**
- Generic core: data primitives, tracker model, and Goal + shared services as internal architecture
- Today/home screen: money left, money spent, + button
- Income/expense entry ≤ 3 taps, with quick date chips and sticky date
- Multiple wallets (cash/bank/e-wallet) and transfers between wallets that don't count as spend
- ~6 default categories that the user can extend; only the amount is required
- Monthly overview (in/out), spend ranking, simple charts
- Week/month grid view for batch backfill
- Offline-first, no signup, no ads

**SHOULD**
- Goals/budgets (generic, flexible periods, progress bar + friendly warning)
- Spike detection + drill-down
- Context tags
- End-of-month forecast ("at this pace you'll have ~X left")
- AI insights on finance data (spending evaluation, suggestions). Only worthwhile after a few weeks of structured data; risks are API cost, privacy, and generic advice
- Recurring transactions / bill reminders
- Learning from category corrections (auto-categorise from past labels and user fixes)
- Balance reconciliation (enter the real balance, show the difference, log it as an "unknown" entry)
- User-set reminders, max 1/day (e.g. a weekend logging reminder that opens the week grid)
- Weekly summary that opens with achievements

**COULD**
- Local backup / CSV export / CSV import from the old app *(the user deliberately moved this to COULD; see risk below)*
- Receipt photo attachment
- Estimated entries ("food that week ≈ 700k", labelled as estimated)
- No-spend-day streak
- Pay-yourself-first (savings are set aside before showing spendable money)
- JARS percentage allocation
- Budget rollover
- One-tap question cards
- Home-screen widget
- UI personalisation (choose cards, colors, icons, order)

**LATER (chosen by in-app survey)**
- Gym log (free-text exercise names the app remembers, kg × reps × sets, PR detection)
- Habits with streaks and the bujo month grid, plus streak freeze
- Sleep (one-tap sleep/wake buttons)
- Reading (yes/no tick, pages optional)
- Notes/plans with plan-vs-done comparison and bujo-style migration of unfinished items
- Cross-tracker correlations (e.g. gaming vs sleep, exercise vs spending)
- Sleep-aware light-workout suggestion
- User-facing custom tracker creation
- Shareable weekly "wrapped" card
- Free-tier limit by number of trackers (decision deferred)

**WON'T (this round)**
- Leaderboards and group challenges with friends
- Shared wallets / group bill splitting
- Community templates
- Health Connect / Apple Health integration
- Web version
- Charging users

## 7. Monetization direction
- **Direction:** freemium.
  - Free: core tracking and local storage.
  - Premium: AI, advanced multi-tracker features, cloud sync/backup.
  - Offer a lifetime plan (common in VN).
  - Never move a previously free feature behind the paywall.
- **Research facts** *(prices are indicative only, from the session's research, so verify before use)*:
  - **VN:** Money Lover and MISA use freemium with yearly or lifetime Premium (MISA ~149k/yr or ~699k lifetime; Money Lover ~599k lifetime). They also sell individual features (bank-linked wallet ~349k/yr, themes).
    - Risk: VN users expect free apps, and there was backlash when Money Lover moved Budget behind its paywall.
  - **International:** YNAB ~$109/yr, Monarch ~$100–200/yr, Copilot ~$95–119/yr. All are pure subscriptions with no ads.
    - The 2026 trend is putting AI behind the paywall.
    - Freemium conversion is roughly 3–8% (estimate).
  - **Alternative model:** the expense app as a funnel for financial products (banks/e-wallets, affiliate cards, loans, investing).
  - **Features people pay for:**
    - Bank sync is the #1 reason internationally, but it is often unreliable.
    - Other paid features: multiple wallets, detailed budgets, shared/family wallets, CSV/Excel export, receipt photos, multi-device sync, no ads, AI assistant, forecasting, recurring bills, net worth.
  - **What users value most:** a clean, easy UI over price, then automatic logging, then goal tools. Copilot is praised for its design and for AI that learns from category corrections.
  - **Habit apps (Habitify):** the free tier allows 3 habits, and Premium unlocks unlimited habits plus deep stats and health integrations. A count-limited free tier fits an extensible tracker app.

## 8. Open questions
- **After a spike alert, what does the user do next?** Unanswered. Drill-down is a partial answer, and the follow-up action is undefined.
- **Backup risk at COULD:** with offline-first and no backup, a lost or changed phone loses all data. Is this acceptable for v1? Is cloud backup Premium-only?
- **Bank sync:** it is the top paid feature in the market, but reading bank notifications/SMS was rejected. Should the in-app survey revisit some form of it (e.g. a bank API)?
- **Free-tier limits:** whether to cap the number of trackers, and at what level. Deferred.
- **AI in v1:** scope, cost model, and privacy approach (on-device vs API) for finance insights.
- **Student segment:** whether an allowance-cycle period (not a monthly salary) belongs in the core Goal/period model.

## Explicitly rejected / out of scope (do not reintroduce)
- Typed rapid-logging syntax as the primary input method (e.g. "-50k cafe", "bench 60x8x3")
- Weekly backfill wizard that steps through days one by one (the week/month grid is kept instead)
- Reading bank notifications or SMS to auto-log spending
- A dedicated AI persona or character voice
- Plan checkboxes in notes that count as done or feed streaks
- "Meeting friends" as its own tracker (use a context tag)
- Finance data in any ranking or sharing
- Handwriting-style fonts
- Mandatory signup, ads, long default category lists, required fields beyond amount, complex charts, more than 1 notification/day by default, long tutorials, a huge built-in gym exercise library
- Web-first or web version (mobile app first)
