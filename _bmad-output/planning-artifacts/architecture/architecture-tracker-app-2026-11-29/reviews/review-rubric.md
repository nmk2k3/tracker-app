# Rubric Review: Architecture Spine, Trabit v1

- **Spine:** `../ARCHITECTURE-SPINE.md` (status: draft, 2026-11-29)
- **Driving spec:** `_bmad-output/specs/spec-tracker-app/SPEC.md` + companions
- **Reviewer lens:** good-spine checklist (divergence points, enforceable rules, safe deferrals, CAP coverage, dimension completeness, decisions-not-rationale, mermaid validity)
- **Date:** 2026-11-29

## Verdict

**Revise before epics.** The spine is well shaped: it fixes most of the real data-model divergence points (money, dates, ids, soft delete, derived balances, transfers, network boundary, layering), and all of CAP-1..CAP-9 are mapped. The rest of the review depends on five gaps. (1) AD-5 contradicts the wallet model. (2) The cross-module write and read path (transaction and joins across `entry` + `fin_*`) is undefined, and the import matrix arguably forbids it. (3) Schema migration on user devices has no failure or recovery rule, and parallel epics can collide in one shared migration sequence. (4) The app-to-survey-worker contract is not pinned. (5) The release and operations envelope is only partly decided. AD-13's rule also does not prevent the divergence it names (app-switcher snapshot).

## Checklist summary

| Criterion | Result | Notes |
| --- | --- | --- |
| Fixes real divergence points, misses none | Partial | Misses: cross-module unit of work and read access (F2), `setting` ownership and keys (F6), first-launch seeding (F7), entry edit and `kind` resync (F8), amount input parsing (F11), survey wire contract (F4), migration sequencing (F3) |
| Every AD Rule enforceable and prevents its divergence | Partial | AD-5 self-contradicts with opening balance (F1). AD-13 does not cover the app-switcher snapshot (F5). AD-11 dependency rule is review-only (F10). AD-6 start-date rule has an edit hole (F9). |
| Nothing under Deferred lets units diverge | Mostly yes | Deferrals are safe. Minor: `is_estimated` ships although estimated entries are deferred (F13). Context tags are not listed (F13). |
| Covers spec CAP-1..CAP-9 | Yes, with gaps | CAP-7 "money left" formula undefined (F12). CAP-9 founder read path undefined (F4). |
| Every owned dimension decided / deferred / open | Partial | Release process, operations/support, privacy-policy hosting and store privacy declarations, migration failure handling and dev-vs-prod survey data are silent (F3, F4, F14) |
| Decisions not rationale | Yes | "Prevents" lines are terse. Deferred "why" column is acceptable. |
| Mermaid diagrams valid | Yes | All three parse by inspection: flowchart TD, erDiagram with the standalone `setting` entity (Mermaid ≥ 10), and flowchart LR with quoted edge labels and a cylinder node. Minor: the dependency diagram omits `survey/domain` and `platform/lock`. Not an error. |

## Findings

### F1 — HIGH — AD-5 "always > 0" contradicts wallet opening balances; the currency lock trigger is too late

- AD-5 says all amounts are INTEGER minor units "always greater than 0". AD-6 adds `opening_balance` to the balance formula. An opening balance is often 0 (a new e-wallet) and can be negative (an overdrawn or credit account). Derived balances can also go negative. Epics will diverge: one adds a CHECK > 0 to `opening_balance`, another allows 0 or negative values.
- `opening_balance` and `start_date` are not listed among the `fin_wallet` columns in AD-3, although AD-6 depends on them.
- The currency "cannot be changed after the first entry". A wallet created before any entry already holds an opening balance in minor units, so changing the exponent afterwards reinterprets it.
- **Fix:** Scope "> 0" to `entry.value` and `fin_transfer.amount`. State that `fin_wallet.opening_balance` is a signed INTEGER in minor units (may be 0 or negative) and that derived balances are signed. List `opening_balance` and `start_date` as `fin_wallet` columns. Lock the currency at the first wallet *or* entry creation, whichever comes first.

### F2 — HIGH — Cross-module unit of work and read access are undefined (AD-3 / AD-9 / AD-2 interact badly)

- `logEntry` must write core `entry` (owned by core `infra/`) and `fin_entry` (owned by finance `infra/`) in **one** SQLite transaction (AD-9). The spine does not say how a transaction spans two modules' repositories. Options include a tx handle passed to repositories, a `platform/db` unit-of-work port, or finance `app/` calling a core `app/` command that accepts a tx. Epics will each invent one, and nested `withTransactionAsync` calls in expo-sqlite fail or deadlock.
- The same applies to deletes. A soft delete of an entry must set `deleted_at` on both `entry` and `fin_entry` (AD-8 says "every row"), and nobody is assigned to do it.
- Reads: balances (AD-6), the monthly overview (CAP-7) and "one aggregate query" for home (AD-14) all join `entry` with `fin_entry`/`fin_category`/`fin_wallet`. The import matrix lets `infra/` import only its own `domain/` and `platform/db`, so finance `infra/` cannot import core's drizzle table objects. One epic will violate the lint, and another will redeclare the `entry` table in finance (two schema definitions of one table).
- **Fix:** Add an AD "Unit of work and cross-module reads". (a) `platform/db` exposes `runInTransaction(tx => …)`, every repository method takes `tx`, and only `app/` commands open transactions (never nested). (b) Core exports its table schema read-only (for example `core/infra/schema` public read API). Tracker `infra/` may import it for SELECT/JOIN, never for writes, and the lint rule encodes this. (c) Soft delete of an entry is a single core command that tracker modules extend through a registered hook, or finance owns the delete command and writes both inside one tx. Pick one.

### F3 — HIGH — Schema migration on user devices: no failure or recovery rule, and a shared migration sequence across parallel epics

- The spine says only "Migrations run at start and stay additive" (AD-14) and "drizzle-kit generated, forward-only" (Conventions). v1 has **no backup** (accepted risk), so a migration that fails or half-applies on a user's phone is unrecoverable data loss. The spine does not say whether migrations run in a transaction, what the UI does on failure, or whether a pre-migration copy of the DB file is kept.
- The rule "each module's tables stay in that module's `infra/schema.ts`" with a single `drizzle/` output folder means two epics on parallel branches each generate `000N_*.sql` plus a `meta/_journal.json` entry. The result is merge conflicts or, worse, silently reordered migrations that have already shipped in a preview build.
- "Additive only" is not defined: new NOT NULL columns without defaults, new indexes and CHECK constraints all need SQLite table rebuilds.
- **Fix:** Add an AD "On-device migration". (a) Migrations run before any query, each inside a transaction. (b) Before the first pending migration, copy the SQLite file to `<db>.pre-<version>.bak` and keep the last one. (c) On failure, show a blocking error screen, never open the app on a partially migrated DB, and keep the backup. (d) Define "additive": new tables, nullable or defaulted columns and indexes only, with no drops or renames and no table rebuilds without a spine change. (e) One migration sequence: regenerate migrations on rebase, never edit a migration that has been merged to `main`, and CI checks that the journal is linear and that `drizzle-kit check` passes. (f) A CI test applies all migrations to a fixture DB from every released schema version.

### F4 — MEDIUM-HIGH — App ↔ survey-worker contract is not pinned (two independently built units)

- `src/survey` and `survey-worker/` will be built separately, but only "POST {surveyId, choice}" is fixed. The following are unspecified:
  - the path and HTTP method
  - JSON field types and the allowed `choice` values (are they bundled in the app or fetched? A GET would contradict "only network use is the user-submitted vote")
  - success and error status codes, idempotency, and timeout or retry behaviour
  - offline behaviour (offline-first constraint: queue, or "try again later"?)
  - when the one-vote-per-install flag is set (before send, or after a 2xx response)
  - where the flag is stored (`survey` has no `infra/` in the seed and may not write core `setting` under AD-3)
- Privacy: the payload holds no identifiers, but the request carries the client IP. The worker has no rule against logging or storing IP, headers or CF metadata, and nothing about Workers Logs or Logpush. That gap undermines the CAP-9 success criterion and the privacy policy.
- The founder's read path ("aggregate counts") has no auth decision.
- The worker has a single production deployment, so `development`/`preview` builds will pollute the real vote counts.
- **Fix:** Add a small "Survey wire contract" block. Pin the path, schema, the `choice` enum bundled in the app, and the response codes (201 accepted, 400 invalid). Set the local flag only after a 2xx response, store it in `setting` under the `survey.` key namespace through a core settings command (see F6), and do not queue when offline: show a retry message. The worker stores only `(survey_id, choice, count)`, never IP or headers, and observability logs are off. The aggregate read is behind a Cloudflare Access or shared-secret route. Add a separate `preview` worker or D1 database for non-production profiles.

### F5 — MEDIUM-HIGH — AD-13 does not prevent the stated divergence (app-switcher exposure)

- AD-13 says it prevents data "showing in the app switcher". The Rule only gates routes on cold start and foreground return. The iOS snapshot is taken when the app goes to background (`AppState` `inactive`), and Android shows the recents thumbnail unless `FLAG_SECURE` is set. Under this Rule the app-switcher thumbnail still shows the last finance screen.
- The rule does not say what happens when the lock is enabled on a device with no biometric or passcode enrolled.
- The spec says "PIN or biometric", and the spine uses the device passcode. That reinterpretation should be tagged `[ASSUMPTION]`.
- **Fix:** Add to the Rule: when the lock is enabled, render an opaque privacy cover on `AppState` change to `inactive`/`background`, and on Android set secure-window via a config plugin (or an equivalent module). Allow enabling the lock only if `hasHardwareAsync && isEnrolledAsync` or a device passcode exists, otherwise disable the toggle. Mark the device-passcode interpretation as an assumption.

### F6 — MEDIUM — The `setting` table has no owner, schema or key namespace

- `setting` is referenced by AD-5 (currency), AD-9 (persistent settings), AD-12 (language), AD-13 (lock) and AD-11 (the survey flag), but AD-3 does not list it among core tables. The ER diagram shows it unconnected and with no columns. Under the "only the owning module's `infra/` writes" rule, finance cannot write the currency and survey cannot write its flag.
- **Fix:** Add `setting(key TEXT PK, value JSON, updated_at)` to AD-3 as core-owned, with namespaced keys (`core.currency`, `core.locale`, `core.lock_enabled`, `survey.<id>.voted`). Other modules read and write it only through core `app/` setting commands and queries, with a typed key registry in `core/domain`.

### F7 — MEDIUM — First-launch seeding is unspecified

- Something must create the finance `tracker` row (and its id that `entry.tracker_id` references) and the default categories with stable keys (AD-10). Nothing says whether this is done by a migration or a first-run command, whether it is idempotent, or how new default categories reach existing users in v1.x. Epics will diverge, for example one hard-codes a finance tracker UUID and another looks it up by primitive.
- **Fix:** Seeding is an idempotent core `app/` bootstrap command that runs after migrations, keyed by stable `key` (upsert-if-absent, never overwriting user edits). The finance tracker is found by a stable `tracker.key = 'finance'`, never by a hard-coded id.

### F8 — MEDIUM — Entry edit semantics: `entry.kind` can go stale

- AD-3 copies `kind` from the category "when the entry is created". AD-10 makes a category's kind immutable, but an entry can be *re-categorised* from an expense category to an income one. Nothing requires `kind` to be resynced, so overview math silently breaks.
- **Fix:** Any command that sets or changes `fin_entry.category_id` also sets `entry.kind` in the same transaction, and a domain invariant test asserts that `entry.kind == category.kind`.

### F9 — LOW-MEDIUM — The AD-6 start-date guard has an edit hole

- Commands reject entries and transfers dated before `start_date`, but nothing governs editing a wallet's `start_date` to a date after existing entries, or editing an entry's date to before the start date.
- **Fix:** Apply the same guard to wallet edits and entry/transfer date edits (reject with a stable error code), or define that entries before `start_date` are excluded from the balance. Pick one.

### F10 — LOW-MEDIUM — The AD-11 dependency rule is enforced only by review

- The lint ban on `fetch`/`XMLHttpRequest` does not catch a third-party package that opens the network. "Any new dependency that opens the network is a spine change" relies on someone noticing.
- **Fix:** Add a CI dependency allowlist (direct dependencies in `package.json` diffed against an approved list in the repo), plus a banned-package list (`expo-updates`, `@sentry/*`, `firebase*`, analytics SDKs, `expo-dev-client` outside the dev profile).

### F11 — LOW-MEDIUM — Amount input parsing is not centralised

- `platform/format` covers *output*. Converting typed or tapped input into minor units (VND has exponent 0, and en/vi use different thousands separators) is not assigned, so the entry, transfer and opening-balance screens will each parse differently.
- **Fix:** `platform/format` (or `core/domain/money`) owns `parseAmount(input, currency, locale) → minor units | error`. All amount inputs use it, and it has unit tests.

### F12 — MEDIUM — The CAP-7 "money left this month" formula is undefined

- The home screen and the overview or charts are separate units bound by "match the sum of the month's entries". "Money left" could mean total balance (AD-6), month income − month expense, or something else. The spine also does not say whether archived wallets count in the total.
- **Fix:** In AD-6 or a new rule, define `money_left = total balance across non-deleted wallets (archived included)` or the alternative, and `month_spent = Σ expense entries with occurred_on in the month`. Put both in `trackers/finance/domain` as the single source for home and overview.

### F13 — LOW — Scope leaks and omissions in Deferred

- `fin_entry.is_estimated` is in the v1 schema, but estimated entries are COULD/deferred. Either drop the column (it can be added later under the additive rule) or note that it stays unused in v1.
- Context tags (SHOULD, a shared service in `tracker-core.md`) are missing from Deferred. Add them: "entry↔tag join table owned by core; AD-3 permits it".
- Error `code` strings have no namespace. Prefix them by module (`fin.wallet_before_start`) to avoid collisions.

### F14 — MEDIUM — The release and operations envelope is partly silent

The environments (EAS profiles) and the provider (EAS + Cloudflare, assumption) are decided. These are not:

- **Release process:** app version and build-number strategy (EAS `autoIncrement`, remote vs local versioning), signing credentials (EAS-managed?), store tracks (internal testing / TestFlight → staged rollout?) and a release checklist beyond the AD-14 timing check. With no OTA updates (AD-11), every hotfix is a full store release. State that and the review-time expectation.
- **Store compliance:** the spec requires a financial-data privacy policy for publication. Where it is hosted (a static page on the same Cloudflare account?) and the Play Data Safety / App Store privacy labels (declaring the survey vote) are not mentioned.
- **Operations:** no crash reporting by design. The spine does not say how defects are learned of (support email in the store listing or settings?). Record this as decided or as an open question.
- **Worker ops:** D1 backup or export of vote counts and the wrangler deploy credentials are not covered. Low stakes, but give them one line.
- **Fix:** Add a short "Release & operations" section with these decisions, or list them as Open Questions with owners.

## Things done well

- The data invariants that matter most for trust are fixed crisply: money as INTEGER minor units, balances derived and never stored, transfers kept out of `entry`, `occurred_on` as a local date string, UUIDv7 with soft delete, and immutable category kind.
- The network boundary is concrete and lint-enforced, and it bans OTA and telemetry SDKs, matching the spec's egress constraint.
- The generic-core-plus-extension-tables model (AD-3) directly satisfies CAP-8's "no migration of finance data" success criterion.
- The Capability → Architecture map is complete for CAP-1..CAP-9 plus the lock and i18n constraints.
- Rules are stated as decisions, and rationale is kept to one-line "Prevents".
