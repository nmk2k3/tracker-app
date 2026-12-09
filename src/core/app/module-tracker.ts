// Core operation for modules (AD-16, AD-18): takes `tx`, never opens a transaction.
import type { Transaction } from '../../platform/db';
import type { Privacy, Tracker, TrackerPrimitive } from '../domain/tracker';
import { findTrackerByModuleKey, insertTracker } from '../infra/tracker-repository';

export interface ModuleTrackerSpec {
  moduleKey: string;
  primitive: TrackerPrimitive;
  name: string;
  privacy: Privacy;
  privacyLocked: boolean;
}

/** Returns the module's tracker by `module_key`, inserting it first if absent. Idempotent. */
export function upsertModuleTracker(tx: Transaction, spec: ModuleTrackerSpec): Tracker {
  return findTrackerByModuleKey(tx, spec.moduleKey) ?? insertTracker(tx, spec);
}

/** The module's tracker by `module_key`, or null before seeding. */
export function findModuleTracker(tx: Transaction, moduleKey: string): Tracker | null {
  return findTrackerByModuleKey(tx, moduleKey);
}
