# Review: Spec ↔ Spine Reconciliation

- **Spine:** `../ARCHITECTURE-SPINE.md` (draft, 2026-11-29)
- **Spec package:** `_bmad-output/specs/spec-tracker-app/` — SPEC.md, tracker-core.md, finance-rules.md, deferred-scope.md, rejected-alternatives.md (market-research.md skipped)
- **Reviewer lens:** load-bearing requirements, constraints and quiet requirements that the spine fails to land, contradicts or weakens, plus spine decisions that contradict the spec. Pure UX/visual or product-only items are out of scope.
- **Date:** 2026-11-29

## Verdict

**Mostly aligned, but not ready to bind.** The spine lands the headline items well: offline-first, the network boundary, derived balances, transfers that are not entries, integer money, local-date bucketing, the i18n parity check, the finance privacy flag and the cold-start budget. Three gaps are structural:

1. The OS backup paths can move the financial database off the device without anyone choosing that.
2. A tracker is modelled as a code module, but the spec says trackers are user-defined.
3. The core cannot express per-category Goals or spike drill-down without importing finance. Budgets are the top SHOULD item, and the spec says the core must not block them.

Several medium findings are rules that are missing or that the spine invented: sticky-date staleness, the lock's app-switcher cover, survey anonymity at the server, the opening-balance sign, and the start-date rejection.

## Summary table

| # | Severity | Area | Spec source | Spine | Type |
|---|---|---|---|---|---|
| F1 | High | OS backup can send data off the device | SPEC Constraints (no data leaves the device; v1 has no backup) | silent (AD-11 covers only the network) | Gap / silent contradiction |
| F2 | High | Trackers are user-defined | tracker-core "Trackers are user-defined"; CAP-8 | paradigm + AD-3 "a new tracker adds a module" | Contradiction |
| F3 | High | Core can't scope Goals or spikes by category | tracker-core Goals/Shared services; deferred-scope "core must not block"; Post-launch decision on spike → category Goal | AD-3, Deferred row 1 | Gap (false claim of sufficiency) |
| F4 | Medium | Survey anonymity at the server, offline behaviour, bundled options | CAP-9; Constraints (only network use is the vote; every v1 feature works offline) | AD-11, survey-worker | Gap |
| F5 | Medium | App lock: app-switcher cover not specified; PIN option dropped | Constraints (optional lock, PIN or biometric) | AD-13 | Weakened / partial |
| F6 | Medium | Sticky date goes stale for daily loggers | CAP-2; "Daily loggers are first-class" | AD-9 (ephemeral zustand, no reset rule) | Gap |
| F7 | Medium | `entry.kind` drifts when an entry's category is edited | CAP-1, CAP-6, CAP-7 success | AD-3 (kind copied only at creation), AD-10 | Gap |
| F8 | Medium | Opening balance sign and zero; negative balances | CAP-4; finance-rules Opening balance | AD-5 "amounts always > 0" | Ambiguity → likely contradiction |
| F9 | Medium | Rejecting entries before `start_date` is a spine-invented rule | CAP-4 (start date only); forgiving backfill (CAP-3) | AD-6 last bullet | Spine decision not in spec |
| F10 | Medium | Default wallet needed for the ≤ 3-tap budget | CAP-1 success, Success signal | silent | Gap |
| F11 | Low | Archived wallets and the total | CAP-4 success | AD-8 (archive) | Gap |
| F12 | Low | Days with only a transfer show as "empty" on the grid | CAP-3 | AD-4 | Ambiguity |
| F13 | Low | `fin_entry.is_estimated` ships a deferred feature's column | finance-rules (Estimated = COULD, not v1) | AD-3 | Scope creep (minor) |
| F14 | Low | Store compliance artifacts: hosted privacy policy, iOS privacy manifest, Play Data Safety | Constraints (privacy policy); Success signal (published on both stores) | silent | Gap |
| F15 | Low | No allowlist for OS permissions | Constraints/Non-goals (no SMS or notification reading); rejected-alternatives | silent (AD-11 covers only network deps) | Gap |
| F16 | Low | Dev and preview builds post votes to the production worker | CAP-9 (counts aggregated for the founder) | Environments | Data-quality gap |
| F17 | Low | Spine does not bind deferred-scope.md or rejected-alternatives.md | deferred-scope "core must not block any of these"; rejected-alternatives "do not reintroduce" | frontmatter companions | Traceability gap |

---

## Findings

### F1 — High — OS-level backup can send the financial database off the device

**Spec:** "No financial, usage, analytics or crash data leaves the device." "v1 has no backup. Losing the phone loses the data, and this risk is accepted."

**Spine:** AD-11 governs only network I/O made by app code. It says nothing about OS backup channels. By default an Expo/Android app has `android:allowBackup=true`, so Android Auto Backup uploads the app's databases to the user's Google Drive. On iOS, iCloud device backup includes the app container, and that typically covers the expo-sqlite database directory unless it is excluded. The finance DB would then leave the device through a channel the spine never decided on. This silently breaks the egress constraint, and it also quietly contradicts "v1 has no backup".

**Fix:** Add a rule, either to AD-11 or as a new AD, that makes an explicit choice:
- **(a) Honour the constraint literally:** set `android.allowBackup: false` (plus `dataExtractionRules`/`fullBackupContent` excluding the DB) through app config or a config plugin, and on iOS mark the DB directory `NSURLIsExcludedFromBackupKey`.
- **(b) Treat encrypted OS backups as user-controlled and outside "leaves the device":** record this as a product decision and reflect it in the privacy policy.

Either way, a CI check should assert the chosen manifest flag.

### F2 — High — "Trackers are user-defined" vs one code module per tracker

**Spec:** tracker-core: "A tracker is one primitive plus a name and settings, following the bullet-journal 'collections' model. Trackers are user-defined." CAP-8: a tracker of a different primitive "can be defined on the core without migrating existing finance data or changing finance-tracker code".

**Spine:** The paradigm is "plug-in tracker modules on a generic core". AD-3 says "A new tracker adds a module and its own tables." That makes adding a tracker a code change. It cannot express a user creating their own "Gaming (Duration)" or "Reading (Yes/no)" tracker at runtime, which is exactly what "user-defined" and the Goals example "Gaming ≤ 10h/week" imply. The `tracker` table (primitive, name, settings) can hold user-created rows, but no module owns the generic behaviour of the primitives.

**Fix:** In the spine, separate **primitive handlers** from **specialised tracker modules**:
- The core (or `trackers/primitives/*`) owns the generic behaviour per primitive: validation of `entry.value` and its unit, aggregation, and streak logic for Yes/no.
- Any user can create a tracker row for any supported primitive without new code.
- Specialised modules (finance; gym later) extend a primitive with their own tables.
- State which primitives the v1 core must accept, even if the UI is hidden. CAP-8's success test should be phrased as "define a Duration tracker as data".

### F3 — High — Core cannot scope Goals or spike detection to a category

**Spec:** A budget is a Goal on the money tracker. After a spike alert, the user "drills down to the source entries and can set a Goal **on that category**". Goals and spike detection are shared services that every tracker inherits. deferred-scope: "The core must not block any of these", and Goals/budgets is SHOULD #1.

**Spine:** The Deferred row claims "AD-3 already gives shared services `entry` and `kind` to filter on." But category lives only in `fin_entry.category_id`, and AD-2 forbids core from importing a tracker module. A core Goal service can therefore filter by tracker and kind, but not by category or any other module-specific dimension. That covers "total spending ≤ X/month" but not "Food ≤ X/month", which is the budget users actually want. Spike drill-down per category has the same problem.

**Fix:** Pick one of these now, because it shapes the core contract:
- **(a)** Add a generic, nullable `entry.subject_key` (or `group_key`). Each module fills it; finance uses its category id. Goals and spikes can then scope on (tracker_id, kind?, subject_key?).
- **(b)** Define a core-owned port such as `DimensionProvider`/`EntryScope`, implemented by modules and injected into core shared services, so core never imports a tracker.

Then update the Deferred row so it no longer overstates what is sufficient. Tags (#friends) can stay a later, additive core `entry_tag` table, but say so.

### F4 — Medium — Survey: anonymity at the server, offline behaviour, bundled options

**Spec:** The payload is the anonymous choice only, with no identifiers. The vote is the only network use in v1. Every v1 feature works offline.

**Spine:** AD-11 controls the payload but not the receiving side:
- **Server side:** A Cloudflare Worker sees the client IP and headers, and Workers logs or analytics may retain them. The spine does not say that the worker must not log or store the IP, user agent or exact timestamps, or that D1 holds only per-choice counts. It also does not say whether to disable Workers Logs/Logpush/observability. "Anonymous" is enforced on only one side.
- **Offline submit:** The spine does not say what happens when the user submits a vote with no network: queue and send later, or fail with a retry message. It also does not say when the one-vote local flag is set (before or after a 2xx). Setting it too early loses votes. Setting it late allows duplicates on retry.
- **Survey options source:** If `surveyId` and the options were fetched from the server, that would be a second network use and would break the constraint.

**Fix:** Extend AD-11:
- The worker stores only `(survey_id, choice, count)`, has logging and observability off, and has no IP-derived storage.
- The survey definition is bundled in the app; there is no fetch.
- Offline submit is either "queued vote sent once when connectivity returns" or "explicit failure plus manual retry". Since the spec says the vote is sent "only when the user explicitly submits", prefer manual retry.
- The local flag is set only after a 2xx.

### F5 — Medium — App lock: app-switcher cover and the PIN option

**Spec:** "An optional app lock (PIN or biometric) is off by default."

**Spine:** AD-13's *Prevents* line promises that no data screen shows "in the app switcher" before unlock, but the *Rule* only gates routes on cold start and foreground. The OS takes the app-switcher snapshot when the app goes **inactive or background**, so a privacy overlay must be rendered on `AppState` `inactive`/`background`. Android also needs `FLAG_SECURE` or an equivalent. The rule does not require either, so the stated guarantee is not landed.

Separately, "No app-specific PIN … is stored" means the "PIN" option becomes "device passcode". On devices with no passcode or biometric enrolled, the lock cannot be enabled at all. That may be acceptable, but it narrows the spec.

**Fix:**
- Add to AD-13: show a blocking privacy overlay on `inactive`/`background` when lock is on, and set the Android secure-window flag (via a config plugin or module) when lock is on.
- State explicitly that "PIN" means the device passcode, and that the lock toggle is disabled with an explanation when nothing is enrolled. Or record this as a spec clarification.
- Optionally add a grace period rule (for example, re-lock after N seconds in the background) so that the quick re-entry daily loggers rely on is not punished.

### F6 — Medium — The sticky date can silently log entries on a stale date

**Spec:** CAP-2: the chosen date stays selected across consecutive entries. Constraint: "Daily loggers are first-class. The design must not over-fit to batch logging."

**Spine:** AD-9 keeps the sticky date in non-persisted zustand, which survives as long as the process lives. Mobile processes often live for days. The spine has no rule for when the sticky date resets. A daily logger who backfilled "Yesterday" last night and opens the app this morning would log into a past date without noticing. The same happens when the app stays open across midnight. That is exactly the over-fit to batch logging the spec forbids, and it creates silent wrong-day data that hurts trust.

**Fix:** Add a domain rule in `core/domain/calendar` or the finance UI store:
- Store the sticky date together with the time it was set and the local day it was set on.
- Reset it to Today when the local date changes, and when the app returns from background after more than N minutes. N is a UX parameter.
- Make "Today" a relative value, not a frozen date string.

### F7 — Medium — `entry.kind` denormalisation drifts on edit

**Spec:** Income or expense is inferred from the category. CAP-7: the home figures and ranking match the sum of the month's entries.

**Spine:** AD-3 copies `kind` from the category "when the entry is created". AD-10 makes the category's kind immutable, which prevents drift from category edits. It does not cover the more common case: a user **edits an entry and picks a different category** of the opposite kind, such as an income category instead of an expense one. If the command updates only `fin_entry.category_id`, then `entry.kind` (which shared services and the overview read) disagrees with the category.

**Fix:** Add to AD-3/AD-10: every command that sets or changes `fin_entry.category_id` re-derives `entry.kind` in the same transaction. Add a domain test for it. Optionally add a debug-build consistency check.

### F8 — Medium — "Amounts always > 0" vs opening balances and negative balances

**Spec:** Each wallet has an opening balance, and the wallet balance is computed from it.

**Spine:** AD-5 says amounts are "always greater than 0", and the conventions table repeats it. The spine does not say whether this applies to `fin_wallet.opening_balance`. If it does:
- A brand-new e-wallet with balance **0**, which is very common, cannot be created.
- An overdrawn bank account or a credit/"pay later" e-wallet with a negative opening balance cannot be represented.

The derived balance can also go negative. That is fine, but `platform/format` should be told to expect negative values.

**Fix:** State that the > 0 rule applies to entry and transfer amounts only. Set `opening_balance` as a signed INTEGER in minor units, allowing ≥ 0 at minimum and negative if product agrees. Require `platform/format` to render negative balances.

### F9 — Medium — Rejecting entries before `start_date` is a spine-invented rule

**Spec:** A wallet has a start date and an opening balance. The spec gives no rejection rule, and the product's identity is forgiving backfill (CAP-3).

**Spine:** AD-6: "Commands reject entries and transfers dated before the wallet's `start_date`." This is defensible for balance integrity. But it is a product-visible behaviour the spec never decided, and it can block a backfilling user, who is the core persona. Three questions are left open:
- What does the user see on the grid for days before the start date?
- Can `start_date` or `opening_balance` be edited later?
- What happens to existing entries if `start_date` moves forward past them?

**Fix:** Either get product sign-off and record it in the spec (finance-rules), or soften the rule. For example, allow the entry and offer "move wallet start date back" with the opening balance adjusted. Either way, add the edit rules for `start_date`/`opening_balance` and define how the CAP-3 grid treats days before the start date.

### F10 — Medium — The ≤ 3-tap budget depends on wallet preselection, which the spine leaves open

**Spec:** CAP-1 and the Success signal: an entry is saved in ≤ 3 taps from home, given an existing category and the correct date.

**Spine:** `fin_entry` requires `wallet_id`, but no rule says how the wallet is preselected, for example a default wallet or the last-used wallet. Without one the tap budget fails as soon as there are several wallets, which CAP-4 encourages. The answer decides persisted state: a `setting` key, or a query for the most recent entry.

**Fix:** Add a finance rule: the entry form preselects the last-used wallet, falling back to a default wallet kept in `setting`. Also say whether that state is persisted, because AD-9 says only the date and drafts are ephemeral.

### F11 — Low — Archived wallets and the total

**Spec:** CAP-4 success: the total equals the sum of wallet balances.

**Spine:** AD-8 archives wallets that rows still reference, but it does not say whether archived wallets count toward the total. If an archived wallet with a nonzero balance is excluded, money silently disappears from the total, which is the product's core pain.

**Fix:** State that archived wallets still count toward the total, or that archiving requires a zero balance (transfer the money out first).

### F12 — Low — Days with only a transfer appear empty on the grid

**Spec:** CAP-3 marks days that have no entries.

**Spine:** AD-4 means transfers are not entries, so a day with only an ATM withdrawal shows as "empty". That may prompt bogus backfill.

**Fix:** Decide whether the grid's "has activity" check includes `fin_transfer`, and put the query rule in the CAP-3 mapping.

### F13 — Low — `is_estimated` column for a deferred feature

**Spec:** finance-rules marks estimated entries as "No (COULD)".

**Spine:** AD-3 already defines `fin_entry.is_estimated`. The column is harmless, but it ships a deferred feature's schema even though the spine's own additive-migration rule would add it cheaply later. It also invites partial UI.

**Fix:** Drop it from the v1 schema, or mark it "reserved, not surfaced in v1".

### F14 — Low — Store compliance artifacts are missing from the build substrate

**Spec:** Publication needs a privacy policy that covers financial data, and the app must be published on both stores.

**Spine:** The spine is silent on the following, and they block submission:
- Where the privacy policy is hosted. Both stores require a URL, which could be a static page next to the survey worker.
- The iOS privacy manifest (`PrivacyInfo.xcprivacy`, set through Expo config) and its required-reason API declarations.
- Google Play Data Safety answers, which must match F1 and F4.

**Fix:** Add a short "Store compliance" note under Environments or the Deferred table, with an owner.

### F15 — Low — No allowlist for OS permissions

**Spec:** No reading of SMS or notifications. These are rejected alternatives that must not be reintroduced.

**Spine:** AD-11 guards network dependencies but not OS permissions. Expo plugins can add permissions transitively.

**Fix:** Add an allowlist for the app-config permissions: `INTERNET` for the survey, and the biometric and Face ID usage strings. Check the generated manifest in CI and block `READ_SMS`, `RECEIVE_SMS`, `BIND_NOTIFICATION_LISTENER_SERVICE`, and similar.

### F16 — Low — Non-production builds post to the production survey

**Spec:** Vote counts are aggregated for the founder to choose the next tracker.

**Spine:** There is a single production worker, "with the URL baked in at build time per EAS profile". Every profile therefore points at production, and development and preview votes pollute the counts.

**Fix:** Either give non-production profiles a separate endpoint or D1 binding, or disable submission outside `production`.

### F17 — Low — Spine does not bind deferred-scope.md or rejected-alternatives.md

**Spec:** The SPEC lists both files as companions in the canonical contract. deferred-scope.md says "The core must not block any of these", and rejected-alternatives.md says "Do not reintroduce these without a new decision".

**Spine:** The frontmatter `companions:` lists only tracker-core.md and finance-rules.md.

**Fix:** Add both files to the companions, so that the hard non-blocking constraint (F3) and the rejected list (F15) are traceable from the spine.

---

## Landed well (no action)

- Offline-first with local SQLite, no account, and no network on the cold path (AD-11, AD-14). Sync readiness through UUIDv7, `updated_at` and tombstones (AD-8).
- Data egress: only `src/survey` may do network I/O, enforced by an ESLint ban, with no analytics, crash or OTA SDKs (AD-11). This needs F1 and F4 to be complete.
- CAP-4/CAP-5 balance and transfer formulas match the spec exactly (AD-4, AD-6). Balances are never stored.
- CAP-7 figures exclude transfers by construction (AD-4).
- Integer minor units and a single app currency, chosen at first launch with VND as the default (AD-5).
- Local-date `occurred_on` and a single calendar module for the grid and the overview (AD-7).
- vi/en parity enforced in CI, and formatting through one module (AD-12).
- Finance is created private and cannot be changed, and future share or rank features must filter (AD-15).
- The < 1 s open budget, measured on a low-end Android release build (AD-14).
- Plans vs done and the gym nested log are deferred correctly, with the binding rule carried forward.
- The cross-platform single codebase decision (AD-1) satisfies the solo-dev constraint.
