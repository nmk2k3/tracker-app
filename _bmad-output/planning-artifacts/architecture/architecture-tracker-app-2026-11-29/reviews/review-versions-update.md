# Review: versions and reality check of the 2026-11-30 spine update

- **Reviewed:** ARCHITECTURE-SPINE.md (updated 2026-11-30). Scope is the UX-driven additions: Stack rows `expo-font`, `@expo-google-fonts/be-vietnam-pro`, `phosphor-react-native` and `expo-haptics`, plus the AD-14 font-embedding bullet. The previously pinned rows got a spot-check only.
- **Lens:** Was every committed decision checked against the registry, the SDK 58 starter and vendor docs, or was it asserted from memory?
- **Review date:** 2026-11-30
- **Prior review:** reviews/review-versions.md (2026-11-29)
- **Verdict: revise (one high finding).** All four new versions exist, are `latest`, and fit Expo SDK 58, RN 0.88.1 and react-native-svg 15.16.0. The `expo-font` config plugin does embed fonts from `@expo-google-fonts/*` packages. However, **Be Vietnam Pro has no tabular figures.** It has no `tnum` feature and its default digits are proportional. That breaks one of the two reasons DESIGN.md gives for choosing it. The memlog's registry check confirmed that the versions exist. It did not check that the font has the features the design depends on.

## Method (all run on 2026-11-30)

- I ran `npm view <pkg> dist-tags / peerDependencies / version` for every new row and every previously pinned row.
- I ran `npm pack expo@58.1.0` and read `bundledNativeModules.json`. I also ran `npm view expo-template-default@sdk-58` (58.0.36).
- I ran `npm pack` on expo-font@58.0.12 and read `plugin/build/{withFonts,utils,withFontsAndroid}.js`.
- I ran `npm pack @expo-google-fonts/be-vietnam-pro@0.4.1` and parsed every TTF with fontTools 4.69.1 (cmap, GSUB feature list, `hmtx` digit advances, `name` table). I cross-checked the upstream google/fonts `ofl/bevietnampro/BeVietnamPro-Regular.ttf` (v1.002) the same way.
- For comparison I parsed the 400 Regular TTF from @expo-google-fonts `inter` 0.4.2, `manrope` 0.4.3, `plus-jakarta-sans` 0.4.2, `roboto` 0.4.3 and `ibm-plex-sans` 0.4.1.
- I ran `npm pack` on phosphor-react-native@3.0.6 and read its package.json `exports`, `src/lib/icon-base.tsx`, `src/defs/*` and the README.
- I ran `npm pack` on @expo/metro-config 58.0.x and @expo/cli (the versions expo@58.1.0 depends on) to check tree-shaking defaults.
- I ran `npm pack expo-haptics@58.0.8` and read its AndroidManifest and API typings.
- I fetched https://docs.expo.dev/develop/user-interface/fonts/.

## New Stack rows

| Row | Spine | Registry `latest` | SDK 58 pin (bundledNativeModules / template) | Peers | Status |
| --- | --- | --- | --- | --- | --- |
| expo-font | 58.0.12 | 58.0.12 (modified 2026-11-27) | `~58.0.12`. It is already a dependency of expo-template-default@sdk-58. | `expo *`, `react *`, `react-native *` | OK |
| @expo-google-fonts/be-vietnam-pro | 0.4.1 | 0.4.1 (the only release line; last published 2025-09-09) | not applicable (pure assets) | none | Version OK. **Fails the design requirement. See F1.** |
| phosphor-react-native | 3.0.6 | 3.0.6 (2026-04-23) | not applicable | `react *`, `react-native *`, `react-native-svg *` | OK with 15.16.0. **See F2 for the cold-start risk.** |
| expo-haptics | 58.0.8 | 58.0.8 | `~58.0.8` | `expo *` | OK. See F5. |

## Findings

### F1 [HIGH] Be Vietnam Pro has no tabular figures, so the `tnum` / `tabular-nums` the design relies on does nothing

- DESIGN.md requires tabular figures in two places. `typography.amount-display` says "Tabular figures (font-feature-settings: tnum)". `typography.amount` says "right-aligned, so columns of numbers line up like a ledger". Line 267 says Be Vietnam Pro was "chosen because it is designed for Vietnamese diacritics **and has tabular figures**. Any replacement must meet the same two bars."
- Evidence: in all 18 TTFs in @expo-google-fonts/be-vietnam-pro@0.4.1, the GSUB features are `aalt, case, ccmp, dnom, frac, liga, locl, numr, ordn, sinf, ss01, subs, sups`. There is **no `tnum`** and no `pnum`/`lnum`. The default digits are proportional: Regular advances for 0–9 range from 385 to 710 units, with 8 distinct widths. The same holds for the upstream google/fonts v1.002 file, which is the only release and comes from a single-commit upstream repo. So no other build of the font would fix this.
- In RN, `fontVariant: ['tabular-nums']` (Android maps it to `fontFeatureSettings "tnum"`, iOS to the CoreText number-spacing feature) silently has no effect on this font. Amount columns will not align, and amounts will visibly shift width as digits change on the entry sheet.
- Vietnamese coverage itself is fine. Every Vietnamese letter with a diacritic (ă â đ ê ô ơ ư in both cases, plus all tone-marked vowels) and ₫ is in the cmap of every weight. metadata.json lists the `vietnamese` subset.
- **Fix (choose one, and decide it in DESIGN.md, which owns tokens; then update the Stack row):**
  - **A. Swap the family** for one that passes both bars. All of these were verified by the same parse: **Inter** (`@expo-google-fonts/inter` 0.4.2: full Vietnamese plus a `tnum` substitution to one width, 1328), **Manrope** (0.4.3: Vietnamese plus `tnum`), or **Plus Jakarta Sans** (0.4.2: Vietnamese plus `tnum`). Roboto (0.4.3) and IBM Plex Sans (0.4.1) have tabular digits **by default**, so they need no feature flag.
  - **B. Keep Be Vietnam Pro for text**, and use a second embedded family that passes both bars (for example Inter) only for `typography.amount*`.
  - **C. Keep Be Vietnam Pro** and render amounts in fixed-width digit cells. I do not recommend this: it is fragile, and it breaks with locale separators and with ₫.
- Also remove the factual claim "has tabular figures" from DESIGN.md, or correct it.

### F2 [MEDIUM] phosphor-react-native imported from its barrel would put about 1,500 icons on the cold path (AD-14)

- 3.0.6 ships 1,512 icon modules. Each `src/defs/<Name>.tsx` builds a `Map` of 6 weights of JSX `Path` elements when the module is evaluated. `lib/module/index.js` re-exports all of them.
- The README says "Phosphor supports tree-shaking". However, in Expo SDK 58 tree shaking is still opt-in. @expo/cli sets `usedExports: optimize && env.EXPO_UNSTABLE_TREE_SHAKING`, and @expo/metro-config sets `inlineRequires: false` by default. So `import { WalletIcon } from 'phosphor-react-native'` bundles and evaluates every icon at startup. This works directly against AD-14's "no heavy libraries on the cold path" and the < 1 s budget on a low-end Android device.
- Compatibility itself is fine. The package imports only `Svg`, `G` and `Path` from `react-native-svg` (all stable APIs), declares `react-native-svg: *` as a peer (so there is no nested copy), and contains no native code.
- **Fix:** add a rule to AD-14 (or the conventions) that icons are imported per file, `import { WalletIcon } from 'phosphor-react-native/src/icons/Wallet'`, which the package's `exports` map explicitly supports. Enforce it with an ESLint `no-restricted-imports` rule on the bare `phosphor-react-native` specifier. An `IconContext` import, if used, should come from `phosphor-react-native/src/lib` or be avoided. Alternatively, generate a small local icon set (the paths for the regular weight only) in `src/ui/icons`. Do not rely on `EXPO_UNSTABLE_TREE_SHAKING`, because it is marked unstable.

### F3 [LOW] AD-14's embedding rule is right, but it should name the files and the per-platform family name

- Confirmed: the expo-font 58.0.12 plugin resolves each `fonts` entry first as a path relative to the project, then through `createRequire(projectRoot/package.json).resolve(p)`. So both `node_modules/@expo-google-fonts/<pkg>/400Regular/<File>.ttf` and a bare module specifier work. The Expo fonts docs show the same `node_modules/@expo-google-fonts/inter/.../Inter_900Black.ttf` pattern. Embedding at build time from the package is supported, and the rule is reality-checked.
- Gaps the spine leaves open:
  - **Which files.** If the plugin is given a directory, it embeds every .ttf in it. The full package is 18 TTFs (about 130 KB each, about 2.4 MB). DESIGN.md uses only 400, 500 and 600, so the config should list exactly those three upright files.
  - **The family name differs by platform.** On iOS the face is registered under its own name (PostScript `BeVietnamPro-SemiBold`, typographic family `Be Vietnam Pro`). On Android the default is the resource file name (`bevietnampro_600semibold`), unless you use the plugin's `android.fonts` object syntax (`{ fontFamily, fontDefinitions: [{ path, weight }] }`), which makes `fontWeight` select the face. The static files also set nameID 1 per weight (`Be Vietnam Pro SemiBold`).
  - Without one decision on this, components will hard-code names that differ by platform.
- **Fix:** add one line to AD-14 or the conventions:
  - The plugin config lists the exact weight files.
  - Android uses the object syntax with one `fontFamily`.
  - `src/ui` typography tokens are the only place a font family or weight name is written.
  - Embedded fonts appear only after a native rebuild (prebuild or EAS). Expo Go won't show them, so typography is checked in a development build.

### F4 [LOW] The spine still records no evidence line for the Stack versions

- Carried over from prior F8. The memlog says "checked via npm registry 2026-11-30", but the spine's Stack table gives no date and no source, and it doesn't tell builders to use `npx expo install`.
- **Fix:** add a line under Stack: "Verified 2026-11-30 against npm, expo-template-default@sdk-58 (58.0.36) and expo@58.1.0 bundledNativeModules.json. Install `expo-*` and native modules with `npx expo install`."

### F5 [INFO] expo-haptics behaviour on Android

- 58.0.8 matches the SDK pin. Its manifest merges `android.permission.VIBRATE`. This is a normal permission with no runtime prompt, but it is listed on the Play listing, which matters little.
- `impactAsync`/`selectionAsync` on Android drive the `Vibrator`. The 58.x API also offers `performAndroidHapticsAsync(type)`, which uses the system haptic constants and respects the user's touch-feedback setting.
- **Suggestion (optional):** for EXPERIENCE.md's "light tick on Save and chip selection", wrap haptics in one `src/ui` helper. It would use `performAndroidHapticsAsync` on Android and `impactAsync(Light)`/`selectionAsync` on iOS, so the feel matches each platform.

## Spot-check of previously pinned rows (2026-11-30)

There are no changes since the 2026-11-29 review. `expo` 58.1.0, `react-native` 0.88.1, `expo-router` 58.0.33, `expo-sqlite` 58.0.18, `drizzle-orm` 0.45.4, `drizzle-kit` 0.31.11, `i18next` 27.2.10, `react-i18next` 18.0.3, `expo-localization` 58.0.5, `expo-local-authentication` 58.0.3, `expo-screen-capture` 58.0.6, `zustand` 5.1.0, `uuid` 14.0.3, `react-native-get-random-values` 2.1.0, `react-native-gifted-charts` 1.4.83, `jest-expo` 58.0.16 and `wrangler` 4.169.1 are all still `latest`. React 19.3.1, TypeScript 7.0.2 and react-native-svg 15.16.1 are newer than the spine. In each case the spine correctly keeps the SDK 58 template or bundled pin (19.3.0, ~6.0.3, 15.16.0). The template is still 58.0.36, and expo `canary` is on 59, so SDK 58 is still current.
