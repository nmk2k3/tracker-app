---
title: 'Story 1.3 (part 1): Language and formatting'
type: 'feature'
created: '2026-12-02'
status: 'done'
baseline_commit: 'c243f433ec7d2e84ce11f9243b22c13f2ceb080b'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-tracker-app-2026-11-29/ARCHITECTURE-SPINE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The app has no i18n runtime and no way to show money or dates, so no screen can be built in the user's language or show amounts the way Vietnamese and English readers expect.

**Approach:** Add i18next in `platform/i18n` (Vietnamese when the device locale starts with `vi`, else English, overridden by a stored `core.language`), and `formatMoney`/`formatDate` in `platform/format` with outputs pinned by tests per locale. Add a Voice and Tone review checklist beside `locales/`.

## Boundaries & Constraints

**Always:**
- Versions as the spine: i18next 27.2.10, react-i18next 18.0.3 (both allowlisted).
- Every user-visible string is an i18next key namespaced by module (`core.*`, `finance.*`, `survey.*`), present in both locale files (AD-12).
- `formatMoney(minor, { variant: 'full' | 'compact' | 'spoken', sign: 'none' | 'income' | 'expense' | 'transfer' })` formats with the active language and the app currency. Intl is used only for the digits. Grouping and decimal separators, symbol placement, compact suffixes and spoken words come from explicit per-locale tables or locale keys, so outputs are identical on every device (Hermes uses the OS formatters).
- Pinned outputs. vi VND: `full` gives `1.250.000 ₫` (U+00A0 before `₫`); `compact` gives `35k` for 35000 and `1,2tr` for 1200000; `spoken` with sign `expense` gives `chi 35.000 đồng`. en USD: `full` gives `$12.50`. Minus is U+2212.
- Signs: `expense` and negative values with sign `none` show `−`; `income` shows `+`; `transfer` shows no sign.
- Dates are local `YYYY-MM-DD` strings parsed without any UTC conversion (never `toISOString`).

**Never:**
- No theme, fonts, tab bar, sheets, focus ring or screens (Story 1.3 part 2). No currency picker or setup flow (Story 1.4).
- No Intl compact notation and no `currencyDisplay: 'name'` (their output varies by OS).
- No new runtime dependency beyond i18next and react-i18next.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Device vi | Locale `vi-VN`, no `core.language` | UI language vi | N/A |
| Device other | Locale `fr-FR`, no `core.language` | UI language en | N/A |
| Stored language | `core.language = 'en'` on a vi device | After startup, UI language en | Unknown stored value falls back to the device language |
| VND full / compact | 1250000, 35000, 1200000, 999, 1000000000 in vi | `1.250.000 ₫`, `35k`, `1,2tr`, `999`, `1tỷ` | N/A |
| Signs | 35000 with `expense` / `income` / `transfer`, and −35000 with `none` | `−35.000 ₫`, `+35.000 ₫`, `35.000 ₫`, `−35.000 ₫` | N/A |
| Spoken | 35000 VND `expense` in vi and en | `chi 35.000 đồng` / an en sentence with sign word, amount and currency | N/A |
| Minor units | 1250 USD in en and vi | `$12.50` / `12,50 US$` | N/A |
| Missing key | `t('core.doesNotExist')` | Returns the key; a test fails if any `t()` literal in `src/` or `app/` has no key | N/A |

</frozen-after-approval>

## Code Map

- `src/platform/i18n/device-language.ts` -- `languageForLocale`, `deviceLanguage` (part 1.2). Reuse; do not duplicate the vi rule.
- `src/ui/database-error-screen.tsx` -- reads `locales/*.json` directly. Switch it to the i18n runtime; it must still render in the device language when the DB failed, so i18n must be initialised synchronously with the device language before the gate runs.
- `app/_layout.tsx` -- `seedModules` is the gate's `init`. Apply a stored `core.language` there after seeding (routes may import core `app`; platform may not import core).
- `src/core/app/setting-commands.ts` -- `getSetting('core.language')` returns `Result<string | null>`.
- `tools/check-locales.mjs` -- key parity only. Plural keys need both `_one` and `_other` in vi and en, because i18next falls back to one/other rules when Hermes lacks `Intl.PluralRules`.
- i18next 27 and react-i18next 18 ship CommonJS builds, so jest needs no transform change. react-i18next pulls `html-parse-stringify` transitively, which is fine (`check:deps` checks direct dependencies only).
- Node 22 Intl: vi `1.250.000 ₫` with U+00A0, en USD `$12.50`. Use `formatToParts` for the digits and apply the locale table's separators.

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `package-lock.json` -- add i18next and react-i18next, exact pins -- stack
- [x] `src/platform/i18n/` -- synchronous `initI18n(language)` with both locale files as resources, `setLanguage`, `currentLanguage`, `useT()` hook re-export, `resolveLanguage(stored, device)`; tests -- AD-12
- [x] `src/platform/format/` -- currency table (code, exponent, per-locale symbol and placement; VND and USD now, extensible), locale tables (separators, compact suffixes `k`/`tr`/`tỷ` vi and `k`/`M`/`B` en, at most one decimal with trailing zeros dropped, no symbol), `formatMoney` with pure `formatMoneyFor(minor, options, { language, currency })`, `configureFormat({ currency })` (default VND), and `formatDate(isoDate, 'short' | 'long')`; tests pin every matrix row per locale -- AD-12
- [x] `locales/vi.json`, `locales/en.json` -- spoken sign words and currency names (`core.money.*`) -- AD-12, UX-DR33
- [x] `src/ui/database-error-screen.tsx`, `app/_layout.tsx` -- error screen uses `t()`; init i18n with the device language at app start; apply stored `core.language` after seeding -- AD-12
- [x] `locales/CHECKLIST.md` -- Voice and Tone review checklist from EXPERIENCE.md (friendly, plain, no guilt, no AI persona, sentence case, short, no emoji or exclamation stacks, no jargon; both languages; key namespacing; plural `_one`/`_other`) -- UX-DR32
- [x] `src/platform/i18n/keys.test.ts` -- scans `src/` and `app/` for `t('…')` literals and fails on any key missing from either locale file -- AD-12

**Acceptance Criteria:**
- Given a fresh clone, when `npm ci` and every gate script run, then each exits 0 with coverage thresholds met.
- Given a database that fails to open, when the error screen shows, then its text comes from i18next in the device language.

## Implementation Notes

- Split from Story 1.3 on 2026-12-02 under the user's standing instruction; part 2 is in `deferred-work.md`. Spec self-approved under the same instruction.

## Spec Change Log

## Review Triage Log

## Design Notes

The active language drives both the UI and formatting: vi formats Vietnamese-style for any currency, en English-style. `formatDate` variants: `short` gives `1/12` in vi and `Dec 1` in en; `long` gives a weekday plus the full date (`Thứ Ba, ngày 1 tháng 12 năm 2026` / `Tuesday, December 1, 2026`). Build the month and weekday names from locale tables, not Intl, for device-independent output.

## Verification

**Commands:**
- `npm ci && npm run typecheck && npm run lint && npm test && npm run check:deps && npm run check:locales && npm run check:migrations && npm run check:gates` -- expected: all exit 0
- `npx expo export --platform android --output-dir <scratch>` -- expected: bundle builds

| # | Source | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | VG, BH | No test starts `RootLayout` on a vi device with a failing DB, so the startup-language AC is unproven | medium | patch | Pre-verified by VG: `initI18n('en')` in `_layout` would keep every test green. |
| 2 | ECH, BH | `translate()` initialises i18next with the formatting language, so a "pure" spoken format can set the active UI language | low | patch | `translate` calls `initI18n(language)` when uninitialised. Fix: initialise with the current or default language, not the requested one (a direct correction). |
| 3 | ECH, BH | Runtime-built keys (`core.money.currency.<CODE>`, `sign.*`, `spoken.*`) and `translate(` calls are not checked | medium | patch | `keys.test.ts` scans only `t('…')` literals. A currency without keys would read a raw key aloud. |
| 4 | BH | Month and weekday names are hard-coded in TS, outside the locale files (and "Chủ Nhật" breaks sentence case) | medium | patch | This conflicts with the Always rule that every user-visible string is an i18next key. Compact suffixes and symbols stay in tables (AD-12 mandates an explicit per-locale table for compact). |
| 5 | ECH, BH | Float division can misprint cents on very large amounts; `absMinor * 10` can overflow | false | reject | Amounts are capped at `MAX_AMOUNT_MINOR` (12 significant digits, epic context), well inside exact double precision. |
| 6 | BH | Compact prints `−0` for a sub-unit expense (4 US cents) | low | patch | The sign comes from the raw value, not the rounded one. Fix: sign from the rounded value (a direct correction) plus a test row. |
| 7 | ECH, VG, BH | The stored `core.currency` is never applied at startup | false | reject | Out of scope by intent ("No currency picker or setup flow (Story 1.4)"); nothing writes the key yet. Story 1.4 wires it next to `completeSetup`. |
| 8 | ECH, BH | Language and currency changes at runtime do not re-render formatted values | false | reject | No runtime language or currency change exists until the Settings story (1.10). |
| 9 | BH | Translation keys are not type-checked | false | reject | An improvement, not a defect; #3 covers missing keys. |
| 10 | BH | The error-screen test pins react-i18next's internal `i18n.t` call list | low | patch | It would break on an extra render while behaviour stays correct. Fix: drop the call-list assertion. |
| 11 | BH | The TZ test cannot fail against a local-time regression | low | reject | The implementation is correct (UTC setters only); a stronger test adds a new fixture for an unlikely regression. |
| 12 | BH | The `getSetting` failure branch in `seedModules` is untested and silent | low | reject | `getSetting('core.language')` cannot fail for a declared key; the device language is the safe fallback. |
| 13 | BH | `check:locales` does not enforce the `_one`/`_other` pairing | low | reject | The only plural keys are the currency names, which #3's test pins. |
| 14 | BH | The vi long date is non-standard; en "1.00 US dollar" uses the singular | low | patch | Standard Vietnamese is "Thứ Ba, ngày 1 tháng 12 năm 2026"; CLDR treats 1.00 as plural. Both are direct template corrections. |
