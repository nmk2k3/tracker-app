// Core tracker commands (AD-9, AD-15, CAP-8): one transaction each; expected failures are values.
import { runInTransaction } from '../../platform/db';
import { fail, ok, type Result } from '../domain/result';
import {
  canChangePrivacy,
  DEFAULT_PRIVACY,
  normalizeTrackerName,
  type Privacy,
  type Tracker,
  type TrackerPrimitive,
} from '../domain/tracker';
import { findTrackerById, insertTracker, updateTrackerPrivacy } from '../infra/tracker-repository';
import { CORE_ERRORS } from './error-codes';

/** Defines a data-only tracker: no `module_key`, private and unlocked; writes only `tracker`. */
export function defineTracker(input: { primitive: TrackerPrimitive; name: string }): Result<Tracker> {
  const name = normalizeTrackerName(input.name);
  if (name === null) return fail(CORE_ERRORS.trackerNameRequired);
  return runInTransaction((tx) =>
    ok(insertTracker(tx, { primitive: input.primitive, name, privacy: DEFAULT_PRIVACY, privacyLocked: false })),
  );
}

/** Changes a tracker's privacy; rejected on a locked tracker such as finance (AD-15). */
export function setTrackerPrivacy(trackerId: string, privacy: Privacy): Result<Tracker> {
  return runInTransaction((tx) => {
    const current = findTrackerById(tx, trackerId);
    if (!current) return fail<Tracker>(CORE_ERRORS.trackerNotFound);
    if (!canChangePrivacy(current)) return fail<Tracker>(CORE_ERRORS.trackerPrivacyLocked);
    if (current.privacy === privacy) return ok(current);
    return ok(updateTrackerPrivacy(tx, trackerId, privacy)!);
  });
}
