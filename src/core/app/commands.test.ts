// Core commands and the module-tracker operation, integration-tested on the real migrations.
import { sql } from 'drizzle-orm';

import { runInTransaction } from '../../platform/db';
import { setDatabase } from '../../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../../platform/db/node';
import { tracker } from '../infra/schema';
import { upsertModuleTracker } from './module-tracker';
import { getSetting, readSetting, setSetting, upsertSettings } from './setting-commands';
import { defineTracker, setTrackerPrivacy } from './tracker-commands';

const MODULE_SPEC = {
  moduleKey: 'demo',
  primitive: 'amount',
  name: 'demo',
  privacy: 'private',
  privacyLocked: true,
} as const;

function rowCounts(db: NodeDatabase) {
  const tables = db
    .all<{ name: string }>(
      sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%'`,
    )
    .map((t) => t.name);
  return Object.fromEntries(
    tables.map((name) => [name, db.all<{ n: number }>(sql.raw(`SELECT count(*) AS n FROM "${name}"`))[0].n]),
  );
}

describe('core commands', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = createTestDatabase();
  });

  afterEach(() => {
    db.$client.close();
    setDatabase(null);
  });

  describe('defineTracker', () => {
    it('defines a data-only, private, unlocked tracker and writes no other table', () => {
      const before = rowCounts(db);
      const result = defineTracker({ primitive: 'duration', name: '  Sleep ' });
      expect(result).toEqual({
        ok: true,
        value: expect.objectContaining({
          primitive: 'duration',
          name: 'Sleep',
          moduleKey: null,
          privacy: 'private',
          privacyLocked: false,
        }),
      });
      expect(rowCounts(db)).toEqual({ ...before, tracker: before.tracker + 1 });
    });

    it.each(['', '   '])('rejects blank name %j without writing', (name) => {
      expect(defineTracker({ primitive: 'count', name })).toEqual({ ok: false, code: 'core.trackerNameRequired' });
      expect(db.select().from(tracker).all()).toHaveLength(0);
    });
  });

  describe('setTrackerPrivacy', () => {
    it('updates an unlocked tracker and bumps updated_at', () => {
      const created = defineTracker({ primitive: 'duration', name: 'Sleep' });
      if (!created.ok) throw new Error('setup');
      jest.useFakeTimers({ now: new Date(Date.parse(created.value.updatedAt) + 1000) });
      try {
        const result = setTrackerPrivacy(created.value.id, 'shareable');
        expect(result.ok && result.value.privacy).toBe('shareable');
        expect(result.ok && result.value.updatedAt > created.value.updatedAt).toBe(true);
      } finally {
        jest.useRealTimers();
      }
    });

    it('rejects a locked tracker and leaves the row unchanged', () => {
      const locked = runInTransaction((tx) => upsertModuleTracker(tx, MODULE_SPEC));
      expect(setTrackerPrivacy(locked.id, 'shareable')).toEqual({ ok: false, code: 'core.trackerPrivacyLocked' });
      expect(setTrackerPrivacy(locked.id, 'private')).toEqual({ ok: false, code: 'core.trackerPrivacyLocked' });
      expect(db.select().from(tracker).all()).toEqual([locked]);
    });

    it('returns the row unchanged, without writing, when privacy is already the requested value', () => {
      const created = defineTracker({ primitive: 'duration', name: 'Sleep' });
      if (!created.ok) throw new Error('setup');
      jest.useFakeTimers({ now: new Date(Date.parse(created.value.updatedAt) + 1000) });
      try {
        expect(setTrackerPrivacy(created.value.id, 'private')).toEqual({ ok: true, value: created.value });
      } finally {
        jest.useRealTimers();
      }
      expect(db.select().from(tracker).all()).toEqual([created.value]);
    });

    it('rejects an unknown tracker', () => {
      expect(setTrackerPrivacy('missing', 'shareable')).toEqual({ ok: false, code: 'core.trackerNotFound' });
    });
  });

  describe('upsertModuleTracker', () => {
    it('inserts once and then returns the existing row by module_key', () => {
      const first = runInTransaction((tx) => upsertModuleTracker(tx, MODULE_SPEC));
      const second = runInTransaction((tx) => upsertModuleTracker(tx, { ...MODULE_SPEC, name: 'renamed' }));
      expect(second).toEqual(first);
      expect(first).toMatchObject({ moduleKey: 'demo', privacyLocked: true, privacy: 'private' });
      expect(db.select().from(tracker).all()).toHaveLength(1);
    });
  });

  describe('settings port', () => {
    it('returns null for a declared key with no row', () => {
      expect(getSetting('core.theme')).toEqual({ ok: true, value: null });
    });

    it('round-trips a declared key and updates the same row', () => {
      expect(setSetting('core.theme', 'dark')).toEqual({ ok: true, value: 'dark' });
      expect(getSetting('core.theme')).toEqual({ ok: true, value: 'dark' });
      expect(setSetting('core.theme', 'light')).toEqual({ ok: true, value: 'light' });
      expect(getSetting('core.theme')).toEqual({ ok: true, value: 'light' });
      expect(rowCounts(db).setting).toBe(1);
    });

    it('accepts a pattern key', () => {
      expect(setSetting('survey.voted.s1', '1')).toEqual({ ok: true, value: '1' });
      expect(getSetting('survey.voted.s1')).toEqual({ ok: true, value: '1' });
    });

    it.each(['foo.bar', 'core.unknown', 'survey.voted.'])('rejects undeclared key %s', (key) => {
      expect(getSetting(key)).toEqual({ ok: false, code: 'core.settingKeyUnknown' });
      expect(setSetting(key, 'x')).toEqual({ ok: false, code: 'core.settingKeyUnknown' });
      expect(rowCounts(db).setting).toBe(0);
    });

    it('rejects writes to read-only core.currency without writing', () => {
      expect(setSetting('core.currency', '{"code":"USD","exponent":2}')).toEqual({
        ok: false,
        code: 'core.settingReadOnly',
      });
      expect(rowCounts(db).setting).toBe(0);
      expect(getSetting('core.currency')).toEqual({ ok: true, value: null });
    });
  });

  describe('setting operations in a transaction', () => {
    it('upsertSettings writes several keys, read-only ones included, and readSetting reads them', () => {
      runInTransaction((tx) =>
        upsertSettings(tx, { 'core.currency': 'c', 'core.language': 'vi', 'core.theme': undefined }),
      );
      expect(
        runInTransaction((tx) => [
          readSetting(tx, 'core.currency'),
          readSetting(tx, 'core.language'),
          readSetting(tx, 'core.theme'),
        ]),
      ).toEqual(['c', 'vi', null]);
      runInTransaction((tx) => upsertSettings(tx, { 'core.language': 'en' }));
      expect(getSetting('core.language')).toEqual({ ok: true, value: 'en' });
      expect(rowCounts(db).setting).toBe(2);
    });

    it('throws on an undeclared key, rolling the caller back', () => {
      expect(() =>
        runInTransaction((tx) => upsertSettings(tx, { 'core.language': 'vi', ['nope' as 'core.theme']: 'x' })),
      ).toThrow(RangeError);
      expect(rowCounts(db).setting).toBe(0);
      expect(() => runInTransaction((tx) => readSetting(tx, 'nope' as 'core.theme'))).toThrow(RangeError);
    });
  });
});
