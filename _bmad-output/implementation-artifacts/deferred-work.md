# Deferred Work

- source_spec: `_bmad-output/implementation-artifacts/spec-1-1-project-starter.md`
  summary: Define and enforce the allowed imports for shared `src/ui/**` (it can currently import module infra, app and core layers).
  evidence: Review verified that `src/ui` → `src/trackers/finance/infra` lints clean. The spine AD-2 matrix and diagram define no rule for `src/ui`, so choosing one is a spine change for the architect before an ESLint zone can be added.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-2-local-db-migrations.md`
  summary: Story 1.2 part 2, generic tracker core: core repositories (tombstone-aware reads), `defineTracker`/`setTrackerPrivacy` (locked-privacy rejection), the settings port with `settings-keys.ts`, and finance `ensureSeeded(tx)` wired into the startup gate after migrations.
  evidence: The Story 1.2 spec was ~2,700 tokens; on 2026-12-01 the user chose to split it. Part 1 (database, safe migrations, iOS backup exclusion, Node test driver, CI migration check) ships first, and part 2 builds on its `platform/db`.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-2-local-db-migrations.md`
  summary: Tighten the dormant released-schema upgrade test so it compares the upgraded schema with a fresh install and each pre-existing table's row values with the pre-migration dump, not just row counts.
  evidence: `src/platform/db/upgrade.test.ts` registers the fixture test only when `drizzle/fixtures/` holds files (from Story 6.1). Its assertions would pass a migration that nulls or mis-maps a column during a drizzle-kit table rebuild.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-2-local-db-migrations.md`
  summary: Decide whether a corrupt existing `trabit.db.bak` can make `backupDatabaseSync` fail on every start (permanent lockout), and if so delete or recreate the destination before backing up.
  evidence: Unverified (maybe-false, medium if real). Settle it with a device or preview-build test that backs up onto a non-database `trabit.db.bak`.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-2-local-db-migrations.md`
  summary: Exclude the database from Android 12+ device-to-device transfer (`dataExtractionRules`) as well as cloud backup.
  evidence: For apps targeting API 31+, `android:allowBackup="false"` stops cloud backup but not device-to-device transfer. AD-20 prescribes only `allowBackup: false`, so this needs a spine decision and a config plugin.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-2-local-db-migrations.md`
  summary: Give a user stuck on the blocking database-error screen a way out (restore from `trabit.db.bak`, export, or a support path).
  evidence: A corrupt `trabit.db` or a migration that always fails blocks the app on every retry. AD-19 defines only the retry screen, so this is a product and spine decision.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-3-language-formatting.md`
  summary: Story 1.3 part 2, visual foundation and app shell: DESIGN.md color, typography, spacing and radius tokens (light and dark, following the system plus the `core.theme` override), Inter 400/500/600 embedded through the expo-font plugin, the platform-native tab bar with the Home tab on the dot-grid canvas, portrait edge-to-edge safe areas, native sheets one level deep, and the 2px focus ring with accessible roles.
  evidence: Story 1.3 has two independently shippable goals; under the user's standing instruction the recommended split was taken on 2026-12-02. Part 1 (i18n runtime, platform/format, strings checklist) ships first. Part 2 still has to settle how Phosphor icons appear in the native tab bar, because NativeTabs accepts only image, SF Symbol or Material icons.

- source_spec: `.impeccable/surfaces/src-trackers-finance-ui-setup.md`
  summary: Setup landmark draw-in, second tile lags and its wash leads its ink: Big Ben starts ~300 ms after the Pagoda (spec 60 ms), lands 96% in ~140 ms, and for one frame its native-driven wash shows before its JS-driven ink.
  evidence: impeccable-motion-reviewer round 4 on the Android dev-client build (step1-drawin.mp4 n82–n92). Suggested fix: drive each sketch's wash opacity from the shared JS `ink` value and cut JS-animated props per frame (merge strokes to ~4–5 paths per drawing), or confirm on a release/preview build that the lag disappears. User chose on 2026-12-06 to ship and defer.

- source_spec: `.impeccable/surfaces/src-trackers-finance-ui-setup.md`
  summary: Setup landmark draw-in, multi-piece strokes burst in late: each stroke's dash uses its summed length, but Android restarts the dash per subpath, so pieces appear only near the end of their slot (pauses mid-draw and a ~400 ms late straggler).
  evidence: impeccable-motion-reviewer round 4 recomputed `src/ui/landmark-sketches.ts`: 7 of 9 Big Ben and 7 of 10 Pagoda strokes have several subpaths. Fix: store a per-stroke `dash` equal to the longest piece and use it for dasharray/offset (or split pieces), and update the DESIGN.md Illustration note.

- source_spec: `.impeccable/surfaces/src-trackers-finance-ui-setup.md`
  summary: Capture and review the redesigned setup on iOS (step 1, step 2, currency picker sheet) to verify safe areas, Dynamic Type, the balanced title and the page sheet's leading Cancel.
  evidence: All Impeccable reviews ran on Android emulator captures only; there is no Mac and no iOS build yet. Needs a user-run EAS build (simulator build plus Appetize, or a device).
- source_spec: `_bmad-output/implementation-artifacts/spec-1-5-log-entry.md`
  summary: The entry sheet disables Lưu with no explanation when no active wallet exists.
  evidence: maybe-false, medium if true. Unreachable in Story 1.5 (wallets cannot be archived or deleted yet); settle it in Epic 3 by archiving every wallet and opening the sheet.
- source_spec: `_bmad-output/implementation-artifacts/spec-1-5-log-entry.md`
  summary: `upsertDefaultCategories` re-creates a default category the user deleted (it only sees live rows).
  evidence: maybe-false, medium if true. Category delete arrives in Story 4.4; settle it by deleting a default category there and restarting the app.
- source_spec: `_bmad-output/implementation-artifacts/spec-1-5-log-entry.md`
  summary: Nothing yet stops the `other` fallback category from being archived, which would make every save without a category fail.
  evidence: maybe-false, medium if true. AD-10 makes the Story 4.4 archive command reject it; verify that story adds the guard and a test.
- source_spec: `_bmad-output/implementation-artifacts/spec-1-5-log-entry.md`
  summary: Entry-sheet amount changes, the inline error and the "Đã lưu" toast rely on Android live regions; VoiceOver on iOS may announce none of them.
  evidence: maybe-false, medium if true. Needs an iOS device or simulator run with VoiceOver (iOS captures are already deferred).
- source_spec: `_bmad-output/implementation-artifacts/spec-1-6-sticky-date.md`
  summary: Install the Maestro CLI and run `.maestro/sticky-date.yaml` (and `.maestro/log-entry.yaml`, which has never run either), in a CI emulator job or locally from WSL against the Windows emulator.
  evidence: Neither the CLI nor an emulator runner exists in CI; setting one up is tooling outside Story 1.6.
- source_spec: `_bmad-output/implementation-artifacts/spec-1-7-home-feed.md`
  summary: Measure NFR2 (Home interactive in < 1 s): on a release build on the named low-end Android reference phone, seed ~1,000 entries, cold-start 5 times with `adb shell am start -W` (force-stop between runs), time each until `home.figures` is drawn, and record the median and the device in the release checklist.
  evidence: Needs a release (EAS) build, which is the user's to run, and a physical low-end phone; only the emulator is available, and an emulator figure would not meet the AC. Story 1.7 keeps AD-14's levers: one `useHomeData()` hook on the query builder, no network, no chart code on the Home route.
- source_spec: `_bmad-output/implementation-artifacts/spec-1-7-home-feed.md`
  summary: Verify that a sideways swipe on the Home day switcher never opens the month picker (the `Pressable` must yield to the swipe's `PanResponder`), with a regression check that drives the real touch hand-off.
  evidence: maybe-false, medium if real. Unit tests call the swiper's handlers directly and cannot fail on this. On the emulator 8 of 9 swipes stepped the day; one swipe right after a System UI ANR opened the picker. Settle with repeated swipes on a healthy device, or a Maestro swipe flow once Maestro runs.
- source_spec: `_bmad-output/implementation-artifacts/spec-1-7-home-feed.md`
  summary: Check how `useHomeData()` scales: `homeEntriesQuery` reads every live entry and the domain recomputes the figures and the feed on each save.
  evidence: maybe-false, medium if real. Unmeasured; settle with the NFR2 run at ~1,000 and ~10,000 entries (time to interactive and time from Save to the updated Home), then bound the feed read or aggregate the figures if needed.
