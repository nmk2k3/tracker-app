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
