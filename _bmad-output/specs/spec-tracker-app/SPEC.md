---
id: SPEC-tracker-app
companions:
  - tracker-core.md
  - finance-rules.md
  - deferred-scope.md
  - rejected-alternatives.md
  - market-research.md
  - ../../planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md
  - ../../planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/DESIGN.md
  - ../../planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/EXPERIENCE.md
sources:
  - ../../planning-artifacts/briefs/brief-tracker-app-2026-11-29/brief.md
  - ../../planning-artifacts/briefs/brief-tracker-app-2026-11-29/addendum.md
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents listed in frontmatter are for traceability — consult them only if you need narrative rationale or prose color this contract intentionally omits.

# Trabit v1

## Why

Vision plus pain. Expense apps assume users log every expense on the day it happens. People who log irregularly forget entries, fall behind, watch balances drift from their wallet, stop trusting the app and quit, which brings back the "money just disappears" problem. The founder lives this: they log in weekend batches, fight a date that defaults to today, and use separate apps for spending and gym. Trabit v1 is a fast, forgiving finance tracker, built first for the founder and then published for anyone. It sits on a generic tracker core so later trackers (gym, habits, sleep, reading), chosen by user vote, can be added without a rewrite. v1 has no moat; it wins on execution: faster entry, clean look, no ads, free core. Solo, self-funded, no deadline.

## Capabilities

- **CAP-1**
  - **intent:** User logs an income or expense with only the amount required; income vs expense is inferred from the category.
  - **success:** From the home screen, with an existing category and the correct date already set, an entry is saved in ≤ 3 taps: add, category, save (amount keystrokes not counted).
- **CAP-2**
  - **intent:** User picks an entry date quickly via chips (Today / Yesterday / Day before / calendar), and the chosen date stays selected across consecutive entries.
  - **success:** Logging 5 entries for the same past date requires selecting that date once.
- **CAP-3**
  - **intent:** User sees a week or month grid that marks days with no entries and logs an entry on a day by tapping it.
  - **success:** Tapping an empty day opens entry with that date preset; one week of backfill takes < 5 minutes.
- **CAP-4**
  - **intent:** User keeps multiple wallets (cash, each bank account, each e-wallet), each with its own start date and opening balance, rolling up to a total.
  - **success:** Each wallet balance = opening balance + its entries + transfers in − transfers out, and the total equals the sum of wallet balances.
- **CAP-5**
  - **intent:** User moves money between wallets (ATM withdrawal, e-wallet top-up) without it counting as income or spending.
  - **success:** A transfer changes both wallet balances, leaves the total unchanged, and does not appear in spending or income figures.
- **CAP-6**
  - **intent:** User categorises entries from ~6 default categories and can add their own; each category is typed income or expense.
  - **success:** A user-created category is selectable in entry, and its entries are counted on the correct side of the overview.
- **CAP-7**
  - **intent:** User sees money left and money spent this month on the home screen, and with one tap opens simple charts, a spending-by-category ranking and income vs spending for the month.
  - **success:** Money left equals the sum of wallet balances. Money spent and the ranking equal the month's expense entries, excluding transfers.
- **CAP-8**
  - **intent:** Finance is one tracker on a generic tracker core (data primitives, user-defined trackers, shared Goal mechanism) so later trackers reuse it; see `tracker-core.md`.
  - **success:** A tracker of a different primitive (e.g. Duration) can be defined on the core without migrating existing finance data or changing finance-tracker code.
- **CAP-9**
  - **intent:** User votes in the app for which tracker comes next and may add a short comment under "Other".
  - **success:** The vote is sent only when the user explicitly submits it. The payload holds the anonymous choice plus, only when the user ticks an unticked-by-default consent box on that submission, the comment; never identifiers or financial data. Vote counts per tracker and consented comments can be read by the founder.

## Constraints

- Offline-first: every v1 feature works with no network. Data is stored on the device and no signup or account is needed. Any later sync runs in the background only.
- The app opens in < 1 second.
- No ads. Free core features never move behind a paywall. Budgets stay free when they ship, because users pushed back hard when Money Lover moved Budget into Premium.
- Ships on Android and iOS, built by one solo developer, so the codebase is cross-platform. The specific technology is decided in architecture.
- Input is by tapping. Typed shorthand is rejected as the primary input.
- No bank sync and no reading of bank notifications or SMS.
- No financial, usage, analytics or crash data leaves the device, and there are no third-party analytics or crash SDKs. The only network use in v1 is the anonymous survey vote with its optional consented comment (CAP-9), sent when the user submits it.
- Finance data is private by default and is never shared or ranked.
- v1 has no app lock and no app-level database encryption; it relies on the OS sandbox, device encryption and the phone's own screen lock.
- One currency applies to the whole app and all wallets.
- The UI ships in Vietnamese and English at launch.
- Daily loggers are first-class. The design must not over-fit to batch logging.
- Notebook-style feel comes from layout, with readable type. No handwriting fonts.
- Store publication requires a privacy policy that covers financial data.
- v1 has no backup, and OS backup (Android Auto Backup, iCloud) is turned off. Losing the phone loses the data, and this risk is accepted for public users too.
- The store privacy labels declare the survey vote (analytics) and the optional consented comment (user content) as data not linked to the user; the privacy policy describes both.

## Non-goals

- Non-finance trackers (gym, habits, sleep, reading, notes) in the UI.
- Bank sync, and reading notifications or SMS.
- Typed shorthand entry.
- Social features: leaderboards, shared or couple wallets, community templates.
- A web version.
- Paid tiers.
- Multiple currencies.
- An in-app lock (deferred; see `deferred-scope.md`).
- Analytics, telemetry or crash-reporting SDKs.
- SHOULD/COULD items in `deferred-scope.md`, including goals/budgets, reconciliation, recurring transactions, spike detection, backup and export.

## Success signal

- The founder uses Trabit as their only expense app for 3 consecutive months and has retired the old app.
- Trabit is published on Google Play and the App Store with a financial-data privacy policy. A typical entry takes ≤ 3 taps, and a week of backfill takes < 5 minutes.
- Post-launch signals: a meaningful share of early users are still logging after 4 weeks (target set after launch), and the in-app survey shows a clear winner for the second tracker.

## Assumptions

- The opening balance and start date (a finance rule in the addendum) are part of v1 wallets, although the brief's scope list does not mention them.
- Reconciliation (SHOULD) and estimated entries (COULD) are deferred as the scope says, even though the addendum lists them among the finance rules.
- Shared services (goals, spike detection, tags, privacy flag) are modelled in the core. Only the finance-private default is visible in v1.
- Publication targets both Google Play and the App Store.
- The user picks the app-wide currency at first launch, and the default is VND.
- The name "Trabit" has been checked only informally for store availability and trademark conflicts. It must be verified when the store listings are created.
