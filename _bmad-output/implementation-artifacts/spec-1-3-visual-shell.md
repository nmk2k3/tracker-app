---
title: 'Story 1.3 (part 2): Visual foundation and app shell'
type: 'feature'
created: '2026-12-02'
status: 'done'
baseline_commit: '613b8cd0f1d50e1692c5a79495d35b0f224888b7'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-tracker-app-2026-11-29/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The app renders unstyled text on a bare stack. Every screen to come needs the DESIGN.md tokens in light and dark, the embedded Inter font, a platform-native tab shell with Home on the dot-grid canvas, and accessible tap targets.

**Approach:** Add a theme module in `src/ui` (tokens, follows the system scheme, overridable by `core.theme`), embed Inter 400/500/600 with the expo-font config plugin, move routes under a `NativeTabs` shell with a Home tab drawn on a dot-grid canvas, and add a shared tap-target primitive with a 2px focus ring and roles. Tab icons are Phosphor glyphs prerendered by a checked-in script.

## Boundaries & Constraints

**Always:**
- Tokens exactly as DESIGN.md: every color token has light and dark values; typography roles use `fontFamily: 'Inter'` with weights 400/500/600 only, and `amount-display`, `amount` and `numpad` use `fontVariant: ['tabular-nums']`; spacing (4/8/12/16/24/32/48, margin 16, tap-min 48) and radius (6/12/20/9999) tokens are the only layout constants in new UI code. Font names appear only in `src/ui` typography tokens (AD-14).
- Theme follows the OS scheme (`app.json` `userInterfaceStyle: "automatic"`); a stored `core.theme` of `light` or `dark` overrides it, `system` or absent follows the OS.
- Inter is embedded at build time through the `expo-font` plugin, listed file by file, with the object form on Android so the family name is `Inter` on both platforms. No font is loaded or fetched at runtime.
- **Decision (2026-12-02, via party mode):** the tab bar is `expo-router/native-tabs`. Tab icons are Phosphor glyphs prerendered by `tools/generate-tab-icons.mjs` (Android vector drawables; iOS template PNGs @1x/2x/3x via a devDependency rasterizer), committed under `assets/tab-icons/`, and CI regenerates and diffs them. No SF Symbols or Material icons.
- Labels come from i18n keys (`core.nav.home`: "Trang chủ" / "Home"). Portrait, edge-to-edge with safe-area insets.
- Every interactive element uses the shared tap target: min 48dp, `accessibilityRole` and state, 2px `focus-ring` outline at 2px offset on keyboard or switch-access focus. Focus order follows visual order.
- No new runtime dependency outside the allowlist.

**Never:**
- No Home content (figures, feed, add button), entry sheet, Calendar/Overview/Wallets tabs or Settings screen (Stories 1.4–1.10, Epics 2–4). No theme or language picker UI.
- No JS tab bar, no runtime font loading, no `expo-splash-screen`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| System light / dark | OS scheme light or dark, no `core.theme` | Light or dark token set | N/A |
| Override | `core.theme = 'dark'` on a light OS (and `light` on dark) | Override wins | Unknown value follows the OS |
| Tab label | vi / en | "Trang chủ" / "Home" | N/A |
| Focus | Tap target gains then loses focus | 2px focus-ring outline shown, then removed | N/A |
| Icon drift | A committed tab icon edited by hand | Icon gate fails in `check:gates` | Fixture proves it |
| Canvas | Home tab | Dot-grid in `dot-grid` color, 16px pitch, behind content | N/A |

</frozen-after-approval>

## Code Map

- `app/_layout.tsx` -- root: `initI18n` at load, `DatabaseGate` with `init={seedModules}` (seeding plus stored `core.language`). Wrap in the theme provider and apply `core.theme` the same way. Move `app/index.tsx` into a `(tabs)` group.
- `src/ui/database-error-screen.tsx` -- unstyled. Restyle with tokens and the tap target; it must render before the DB, so its theme comes from the OS scheme only.
- `src/core/domain/settings-keys.ts` -- `core.theme` is declared; `getSetting` returns `Result<string | null>`.
- `jest.config.js` `ESM_PACKAGES` -- add any ESM-only package (Phosphor's raw sources are TSX). `react-native-svg` renders in jest without a mock.
- `expo-router/native-tabs` (expo-router 58.0.33) needs only `react-native-screens` 4.30.1, already installed and allowlisted. Its icons accept image sources and Android drawables, not SVG components.
- `@expo-google-fonts/inter` 0.4.2 static files: `400Regular/Inter_400Regular.ttf`, `500Medium/Inter_500Medium.ttf`, `600SemiBold/Inter_600SemiBold.ttf`. Install `expo-font`, the Inter package and `react-native-svg` with `npx expo install` (all allowlisted).
- `tools/check-gates.mjs`, `tools/gate-fixtures/` -- the icon gate needs a known-bad fixture.

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `app.json` -- `npx expo install expo-font @expo-google-fonts/inter react-native-svg`; expo-font plugin (iOS file list; Android object form, family `Inter`, weights 400/500/600); `userInterfaceStyle: "automatic"` -- AD-14
- [x] `src/ui/theme/` -- color, typography, spacing and radius tokens; `ThemeProvider` and `useTheme()` resolving OS scheme plus preference; `resolveThemePreference(stored)`; tests -- UX-DR1–3
- [x] `src/ui/tap-target.tsx` -- shared pressable: min 48, required role and label, focus-ring outline on focus; tests -- UX-DR33
- [x] `src/ui/dot-grid-canvas.tsx` -- react-native-svg pattern background (1px dots, 16px pitch, `dot-grid` color) -- UX-DR4
- [x] `tools/generate-tab-icons.mjs`, `assets/tab-icons/`, `package.json` script `icons:generate` and `check:icons` -- glyph SVGs from a pinned Phosphor source (devDependency), Android vector drawable plus iOS PNGs, deterministic output; `check:icons` regenerates to a temp dir and diffs; gate fixture; CI step -- decision above
- [x] `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `app/_layout.tsx` -- NativeTabs with the Home tab (icon from assets, label `core.nav.home`, theme tint colors), Home on the dot-grid canvas, theme provider plus `core.theme` applied after seeding -- UX-DR31, UX-DR34
- [x] `src/ui/sheet-options.ts` -- shared native-stack sheet options for later routes (`formSheet`, detents, grabber, `lg` top radius); test -- UX-DR34
- [x] `src/ui/database-error-screen.tsx` -- tokens and tap target -- UX-DR33
- [x] `locales/vi.json`, `locales/en.json` -- `core.nav.home` -- AD-12

**Acceptance Criteria:**
- Given a fresh clone, when `npm ci` and every gate script (including `check:icons`) run, then each exits 0 with coverage thresholds met.
- Given `npx expo config`, when it is inspected, then the expo-font plugin lists the three Inter files and `userInterfaceStyle` is `automatic`.
- Given `npx expo export --platform android`, when it runs, then the bundle builds and contains no runtime font loading.

## Implementation Notes

- Split from Story 1.3 and self-approved on 2026-12-02 under the user's standing instruction. The tab-icon approach was settled in party mode (Winston, Sally, Amelia; Indie on scope).

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm ci && npm run typecheck && npm run lint && npm test && npm run check:deps && npm run check:locales && npm run check:migrations && npm run check:icons && npm run check:gates` -- expected: all exit 0
- `npx expo export --platform android --output-dir <scratch>` -- expected: bundle builds
- `npx expo-doctor` -- expected: no issues (report if auto mode blocks it)

**Manual checks (if no CLI):**
- On an Android emulator or preview build: native bottom tab bar with the Home icon and "Trang chủ", dot-grid behind Home, dark mode follows the system. iOS is checked in the AD-20 preview build.

| # | Source | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | ECH, VG, BH | `generate()` runs `rmSync(outDir, {recursive, force})` on any `--out`, so `--out .` deletes the repo | high | patch | Confirmed at `tools/generate-tab-icons.mjs:72`. Fix: delete only the `android/` and `ios/` subfolders it owns, and refuse a non-empty directory that is not an icon output. |
| 2 | ECH, VG | `--out` is silently ignored with `--check` | low | reject | Developer-only flag mix; harmless. |
| 3 | ECH, BH | Plugin: bare ENOENT when the source is missing; stale drawables are never removed | false | reject | A missing source fails loudly; EAS and `prebuild --clean` start from a fresh `android/`, so nothing stale survives. |
| 4 | ECH, BH | A stored `core.theme` override never reaches native UI (status bar, window, keyboard, alerts, sheets) | medium | patch | `setThemePreference` feeds only React context. RN 0.88 exposes `Appearance.setColorScheme`, so no new dependency is needed. |
| 5 | ECH, BH | Tab label hard-codes `fontWeight: '500'` with meta's size and drops line height | low | patch | Breaks "tokens are the only constants". Fix: a `tabLabel` typography token. |
| 6 | ECH, BH | Dots are `r={1}` (2px diameter); DESIGN.md says 1px dots | low | patch | DESIGN.md line 252. Fix: `r={0.5}`. |
| 7 | ECH, BH | `TapTarget` overwrites a caller's `accessibilityState.disabled` with `false` | low | patch | It sets `disabled: !!disabled` unconditionally. Fix: OR in the caller's value (a direct correction). |
| 8 | ECH | `TapTarget` hard-codes `focusable`/`accessible`; the ring can stay on a target disabled while focused | low | reject | No caller opts out; disabling while focused is not a current flow. |
| 9 | VG | No test that a stored `core.theme` reaches screens through RootLayout's provider | medium | patch | Pre-verified: removing `<ThemeProvider>` keeps every test green. |
| 10 | VG, BH | `app.json` `userInterfaceStyle: automatic` and the expo-font Inter registration are untested | medium | patch | Pre-verified: reverting either passes every gate. |
| 11 | VG, BH | `plugins/with-tab-icons.js` copy step is untested | medium | patch | Pre-verified: a wrong destination segment passes every test. |
| 12 | BH | Icon names in the layout are typed by hand, separately from the generator | low | patch | A rename breaks only at runtime. Fix: a test that the referenced drawable and PNG exist in the generator output. |
| 13 | BH | No `.gitattributes`, so CRLF checkouts break the byte-exact icon gate | low | patch | One-file fix: `*.xml text eol=lf`, `*.png binary` for icon paths. |
| 14 | BH | PNG bytes may differ across OS/CPU rasterizer binaries | low | reject | The founder and CI both run Linux x64; regenerate there (noted). |
| 15 | BH | `TapTarget` caller `style` can push the minimum below 48 | low | patch | Fix: apply the minimum after the caller style (a direct correction). |
| 16 | BH | Focus ring and onFocus are effectively Android-only; focus order untested | low | reject | RN platform limitation; checked manually on the AD-20 preview build. |
| 17 | BH | `TapTarget` gives no pressed feedback | low | patch | The Retry button shows no response to a press. Fix: a pressed opacity from tokens. |
| 18 | BH | Token tests check only 6 of 17 colors | low | patch | A typo in the other 11 passes. Fix: assert the full DESIGN.md table. |
| 19 | BH | Bundle-has-no-font-loading and `expo config` ACs are not gated | false | reject | #10 asserts the config; nothing in `src/` or `app/` imports `useFonts`/`loadAsync` (lint-visible). |
| 20 | BH | Tab tests cannot catch a wrong NativeTabs prop shape | false | reject | `app/(tabs)/_layout.tsx` is typechecked against the real `expo-router/native-tabs` types. |
| 21 | BH | Icon gate fixture copies PNGs needlessly and proves only one failure mode | low | reject | It proves the gate fails; extra modes add little. |
| 22 | BH | `DatabaseErrorScreen` nests a second `ThemeProvider`; redundant `useMemo` | low | reject | Intentional: the error screen must follow the OS only. |
| 23 | BH | `sheetOptions` has no caller | false | reject | Shared options for later sheets by design (spec task). |
