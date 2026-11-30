# Review: versions and reality check of the Trabit v1 architecture spine

- **Reviewed:** ARCHITECTURE-SPINE.md (draft, 2026-11-29)
- **Lens:** Is every committed technology and version confirmed against the npm registry, the Expo SDK 58 starter, and current vendor docs rather than taken from memory?
- **Review date:** 2026-11-29
- **Verdict:** All 18 Stack rows exist and are the current releases. The stack mostly matches Expo SDK 58. There is one real gap (uuid v7 needs a random-number polyfill that the stack doesn't list), one version that doesn't match Expo's bundled pin (react-native-svg), and one drizzle setup requirement the spine doesn't mention. The spine also records no evidence or sources for its versions. This review now supplies that evidence.

## Method

I ran the following checks on 2026-11-29:

- `npm view <pkg>@<ver> version` for every Stack row, and `npm view <pkg> version` to get the latest release.
- `npm view expo-template-default@sdk-58 dependencies devDependencies`. The template is version 58.0.36.
- I ran `npm pack expo@58.1.0` and read `bundledNativeModules.json`.
- I ran `npm pack` on drizzle-orm@0.45.4, uuid@14.0.3, expo-sqlite@58.0.18, expo-local-authentication@58.0.3 and expo-crypto@58.0.9, and read their source and type definitions.
- I read peer dependencies for react-native-gifted-charts, gifted-charts-core, react-native-svg, react-native and jest-expo.
- I fetched the Cloudflare D1 pricing page: https://developers.cloudflare.com/d1/platform/pricing/

## Stack table check

| Row | Spine | Exists | Latest | SDK 58 template or bundledNativeModules | Status |
| --- | --- | --- | --- | --- | --- |
| Expo SDK | 58.1.0 | yes | 58.1.0 | template `~58.1.0` | OK |
| React Native | 0.88.1 | yes | 0.88.1 | `0.88.1` | OK |
| React | 19.3.0 | yes | 19.3.1 | `19.3.0` (exact pin) | OK. Keep the template pin and don't take 19.3.1. |
| TypeScript | ~6.0.3 | yes | 7.0.2 | template devDependency `~6.0.3` | OK. This matches the Deferred row about TypeScript 7. |
| expo-router | 58.0.33 | yes | 58.0.33 | `~58.0.33` | OK |
| expo-sqlite | 58.0.18 | yes | 58.0.18 | `~58.0.18` | OK. See F3. |
| drizzle-orm | 0.45.4 | yes | 0.45.4 (`latest`; 1.0.0-rc.6 is on `rc`) | not applicable. Its peer dependency is `expo-sqlite >=14.0.0`. | OK. See F3. |
| drizzle-kit | 0.31.11 | yes | 0.31.11 | not applicable | OK |
| i18next | 27.2.10 | yes | 27.2.10 | not applicable | OK |
| react-i18next | 18.0.3 | yes | 18.0.3 | not applicable | OK |
| expo-localization | 58.0.5 | yes | 58.0.5 | `~58.0.5` | OK |
| expo-local-authentication | 58.0.3 | yes | 58.0.3 | `~58.0.3` | OK. See F5. |
| zustand | 5.1.0 | yes | 5.1.0 | not applicable | OK |
| uuid | 14.0.3 | yes | 14.0.3 | not applicable | **Gap. See F1.** |
| react-native-gifted-charts | 1.4.83 | yes | 1.4.83 (modified 2026-11-17) | not applicable | OK, with a caveat. See F4. |
| react-native-svg | 15.16.1 | yes | 15.16.1 | **`15.16.0` (exact pin)** | **Mismatch. See F2.** |
| jest-expo | 58.0.16 | yes | 58.0.16 | `~58.0.16` | OK. Its peer dependencies are `@react-native/jest-preset ^0.88.1` and `jest ^29 \|\| ^30`. Neither is listed in the stack. |
| wrangler | 4.169.1 | yes | 4.169.1 | not applicable | OK. It needs Node `>=22.12.0`. |

## Findings

### F1 [HIGH] uuid v14 needs a `crypto.getRandomValues` polyfill on React Native, and the stack doesn't list one

- uuid@14.0.3 ships `v7`. Its `dist/rng.js` is `return crypto.getRandomValues(rnds8);` with no fallback, so it depends on the global WebCrypto object.
- The package README, under "Known issues", tells React Native and Expo users to install `react-native-get-random-values` and import it before `uuid`.
- `expo-crypto` exposes `getRandomValues` only as a module function. It does not define the `globalThis.crypto` global on native platforms.
- I found no source confirming that RN 0.88 or Expo SDK 58 provide a global `crypto.getRandomValues`.
- Without a polyfill, the first `logEntry` call would throw at runtime. AD-8 makes every primary key a UUIDv7, so every write would fail.
- **Fix (choose one) and add it to the Stack:**
  - **Option A:** add `react-native-get-random-values` **2.1.0**. Its peer dependency is `react-native >=0.81`. Import it as the first line of the app entry, before anything that imports `uuid`.
  - **Option B (stays inside the Expo SDK):** add `expo-crypto` **~58.0.9** and `expo-standard-web-crypto` **58.0.7**, and call `polyfillWebCrypto()` first in the entry.
- Also add a rule to the Consistency Conventions "Ids & dates" row so the import-order requirement is written down.

### F2 [MEDIUM] react-native-svg 15.16.1 doesn't match the version Expo SDK 58 expects

- `bundledNativeModules.json` in expo@58.1.0 pins `"react-native-svg": "15.16.0"`, an exact version with no range. 15.16.1 was published on 2026-11-05.
- `npx expo install` would install 15.16.0, and `expo doctor` will report 15.16.1 as a mismatch.
- **Fix:** set react-native-svg to **15.16.0**, or change the row to say "the version `npx expo install` selects".

### F3 [MEDIUM] drizzle live queries need `enableChangeListener: true`, and the spine doesn't say so

- drizzle-orm@0.45.4 still ships `drizzle-orm/expo-sqlite`, with `driver`, `migrator` and `query` exports. `useLiveQuery` is in `expo-sqlite/query`.
- `useLiveQuery` is built on expo-sqlite's `addDatabaseChangeListener`. The expo-sqlite@58.0.18 typings say that listener only works when the database is opened with `enableChangeListener: true`.
- Without that option, the query hooks that AD-9 requires would never refresh.
- **Fix:** in AD-9, or in a note on `platform/db`, require `openDatabaseSync(name, { enableChangeListener: true })`. Also name `drizzle-orm/expo-sqlite/migrator` (`useMigrations`) as the way migrations run at startup, as AD-14 requires.

### F4 [LOW] react-native-gifted-charts on RN 0.88 with the New Architecture

- 1.4.83 has wildcard peer dependencies (`react`, `react-native`, `react-native-svg`). Its only dependency is `gifted-charts-core@0.1.85`. It contains no native code, so it runs wherever react-native-svg runs, and react-native-svg 15.16 supports Fabric.
- I could not confirm, beyond reading the peer dependencies, that it was tested on RN 0.88 specifically.
- It has optional peer dependencies on `expo-linear-gradient` or `react-native-linear-gradient`. These are needed for gradient fills such as area charts.
- **Fix:** if gradients are used, add `expo-linear-gradient` **~58.0.4**, the SDK 58 bundled version. Smoke-test one bar chart and one line chart in the first development build. The [ASSUMPTION] tag is not needed, but a one-line "verify in dev build" note is worthwhile.

### F5 [LOW] Passcode fallback works, but AD-13 should state the setting it depends on

- expo-local-authentication@58.0.3 `authenticateAsync` supports `disableDeviceFallback`, which defaults to `false`. With the default, iOS uses `LAPolicyDeviceOwnerAuthentication`, which allows the device passcode. It also supports `fallbackLabel`, `biometricsSecurityLevel` and the error `passcode_not_set`.
- So "device biometric or passcode" is supported.
- **Fix:**
  - State in AD-13 that `disableDeviceFallback` must stay `false`.
  - Handle `passcode_not_set` and `not_enrolled` by refusing to turn the lock on.
  - Set `faceIDPermission` through the expo-local-authentication config plugin (`NSFaceIDUsageDescription`). AD-1 allows only config plugins, so this matters.

### F6 [INFO] `expo-updates` is not in the SDK 58 default template

- expo-template-default@sdk-58 (58.0.36) does not include `expo-updates` in its dependencies. It does appear in bundledNativeModules as `~58.0.23`, which only means it can be installed.
- AD-11's "do not install" rule is therefore consistent with the starter, and nothing needs removing.
- **Suggestion:** add a CI check that fails if `expo-updates` appears in `package.json`.
- The template does include `expo-web-browser`, `expo-image`, `@expo/ui`, `expo-glass-effect`, `react-native-web` and others. None of them opens the network on its own, but `expo-web-browser` and `expo-linking` open URLs. Consider removing any of these the app doesn't need when scaffolding, as AD-11 implies.

### F7 [INFO] Cloudflare Workers + D1 free plan still exists

- Cloudflare's D1 pricing page (fetched 2026-11-29) says D1 is available on the Workers Free plan. The limits are 5M rows read per day, 100k rows written per day, 5 GB of storage and 10 databases. The daily limits reset at 00:00 UTC.
- This is more than enough for anonymous survey votes.
- **Suggestion:** downgrade the [ASSUMPTION] tag to a confirmed choice. Note that wrangler 4.169.1 needs Node >=22.12 in the developer's WSL environment.

### F8 [INFO] Process: the spine records no evidence for its versions

- The Stack table states versions with no source, no date checked and no link to the template. They do turn out to be correct, apart from F1 and F2.
- **Suggestion:** add one line under Stack, for example: "Versions verified 2026-11-29 against npm, expo-template-default@sdk-58 (58.0.36) and expo@58.1.0 bundledNativeModules.json. Install native modules with `npx expo install`."

## Confirmed and not at risk

- Expo SDK 58.1.0 is the current SDK. `expo` `latest` is 58.1.0; the canary line is 59.
- RN 0.88.1 and React 19.3.0 match the template, and RN's peer dependency is `react ^19.3.0`.
- TypeScript ~6.0.3 is the template pin. TypeScript 7.0.2 is out, and deferring it is the right call.
- All `expo-*` rows and jest-expo match bundledNativeModules exactly.
- drizzle-orm 0.45.4 is `latest`. The 1.0 line is still at release candidate, so 0.45.x is the right choice for now. Upgrading to 1.0 later is a separate decision.
