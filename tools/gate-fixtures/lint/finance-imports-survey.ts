// @lint-as: src/trackers/finance/app/bad-cross-module.ts
// @expect: import/no-restricted-paths
// Imports an existing scaffold file so the resolver succeeds and the zone rule (not no-unresolved) fires.
import '@/survey/app/.gitkeep';

export {};
