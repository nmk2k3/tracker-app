import { newId, nowIso } from './ids';

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('newId', () => {
  it('returns a UUIDv7 string', () => {
    expect(newId()).toMatch(UUID_V7);
  });

  it('returns unique, time-ordered ids', () => {
    const ids = Array.from({ length: 50 }, () => newId());
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(ids);
  });
});

describe('nowIso', () => {
  it('formats an instant as UTC ISO-8601', () => {
    expect(nowIso(new Date(Date.UTC(2026, 11, 1, 23, 30)))).toBe('2026-12-01T23:30:00.000Z');
  });

  it('defaults to the current instant', () => {
    const before = Date.now();
    const value = Date.parse(nowIso());
    expect(value).toBeGreaterThanOrEqual(before);
    expect(value).toBeLessThanOrEqual(Date.now());
  });
});
