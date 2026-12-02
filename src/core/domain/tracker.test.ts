import {
  canChangePrivacy,
  DEFAULT_PRIVACY,
  isPrivacy,
  isTrackerPrimitive,
  normalizeTrackerName,
  TRACKER_PRIMITIVES,
} from './tracker';

describe('tracker domain (AD-3, AD-15)', () => {
  it('lists the five primitives', () => {
    expect(TRACKER_PRIMITIVES).toEqual(['amount', 'duration', 'count', 'yes_no', 'nested']);
  });

  it.each([...TRACKER_PRIMITIVES])('accepts primitive %s', (p) => {
    expect(isTrackerPrimitive(p)).toBe(true);
  });

  it.each(['money', '', 1, null, undefined])('rejects primitive %j', (p) => {
    expect(isTrackerPrimitive(p)).toBe(false);
  });

  it('recognises privacies and defaults to private', () => {
    expect(isPrivacy('private')).toBe(true);
    expect(isPrivacy('shareable')).toBe(true);
    expect(isPrivacy('public')).toBe(false);
    expect(isPrivacy(undefined)).toBe(false);
    expect(DEFAULT_PRIVACY).toBe('private');
  });

  it.each([
    ['  Sleep ', 'Sleep'],
    ['Run', 'Run'],
    ['', null],
    ['   \t\n', null],
  ])('normalises name %j to %j', (input, expected) => {
    expect(normalizeTrackerName(input)).toBe(expected);
  });

  it('allows privacy changes only on unlocked trackers', () => {
    expect(canChangePrivacy({ privacyLocked: false })).toBe(true);
    expect(canChangePrivacy({ privacyLocked: true })).toBe(false);
  });
});
