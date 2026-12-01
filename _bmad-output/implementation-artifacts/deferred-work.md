# Deferred Work

- source_spec: `_bmad-output/implementation-artifacts/spec-1-1-project-starter.md`
  summary: Define and enforce the allowed imports for shared `src/ui/**` (it can currently import module infra, app and core layers).
  evidence: Review verified that `src/ui` → `src/trackers/finance/infra` lints clean. The spine AD-2 matrix and diagram define no rule for `src/ui`, so choosing one is a spine change for the architect before an ESLint zone can be added.
