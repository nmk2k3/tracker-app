// Generic tracker model (AD-3, AD-15). Pure TS.

/** How a tracker's `entry.value` is read (AD-3). */
export const TRACKER_PRIMITIVES = ['amount', 'duration', 'count', 'yes_no', 'nested'] as const;
export type TrackerPrimitive = (typeof TRACKER_PRIMITIVES)[number];

export const PRIVACIES = ['private', 'shareable'] as const;
export type Privacy = (typeof PRIVACIES)[number];

/** Data-only trackers start private: the safe side of AD-15. */
export const DEFAULT_PRIVACY: Privacy = 'private';

export interface Tracker {
  id: string;
  primitive: TrackerPrimitive;
  name: string;
  settings: string;
  privacy: Privacy;
  privacyLocked: boolean;
  /** Null for a data-only tracker; set for a module's single-instance tracker (AD-18). */
  moduleKey: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Entry {
  id: string;
  trackerId: string;
  /** Local calendar date `YYYY-MM-DD` (AD-7). */
  occurredOn: string;
  value: number | null;
  kind: string | null;
  subjectKey: string | null;
  note: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function isTrackerPrimitive(value: unknown): value is TrackerPrimitive {
  return typeof value === 'string' && (TRACKER_PRIMITIVES as readonly string[]).includes(value);
}

export function isPrivacy(value: unknown): value is Privacy {
  return typeof value === 'string' && (PRIVACIES as readonly string[]).includes(value);
}

/** The trimmed tracker name, or null when it is blank. */
export function normalizeTrackerName(name: string): string | null {
  const trimmed = name.trim();
  return trimmed === '' ? null : trimmed;
}

/** Whether a tracker's privacy may change (AD-15). */
export function canChangePrivacy(tracker: Pick<Tracker, 'privacyLocked'>): boolean {
  return !tracker.privacyLocked;
}
