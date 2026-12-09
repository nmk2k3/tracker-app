// Core repositories on the real migrations (AD-16, AD-17), via the Node test driver.
import { eq } from 'drizzle-orm';

import { runInTransaction } from '../../platform/db';
import { setDatabase } from '../../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../../platform/db/node';
import { findEntryById, insertEntry, listEntriesByTracker } from './entry-repository';
import { entry, setting } from './schema';
import { getSettingValue, upsertSetting } from './setting-repository';
import { findTrackerById, findTrackerByModuleKey, insertTracker, updateTrackerPrivacy } from './tracker-repository';

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('core repositories', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = createTestDatabase();
  });

  afterEach(() => {
    db.$client.close();
    setDatabase(null);
  });

  describe('tracker', () => {
    it('inserts with a UUIDv7 id, timestamps and defaults', () => {
      const t = runInTransaction((tx) =>
        insertTracker(tx, { primitive: 'duration', name: 'Sleep', privacy: 'private' }),
      );
      expect(t).toMatchObject({
        primitive: 'duration',
        name: 'Sleep',
        privacy: 'private',
        privacyLocked: false,
        moduleKey: null,
        settings: '{}',
      });
      expect(t.id).toMatch(UUID_V7);
      expect(t.createdAt).toBe(t.updatedAt);
    });

    it('finds by id and by module key', () => {
      const t = runInTransaction((tx) =>
        insertTracker(tx, {
          primitive: 'amount',
          name: 'finance',
          privacy: 'private',
          privacyLocked: true,
          moduleKey: 'finance',
        }),
      );
      runInTransaction((tx) => {
        expect(findTrackerById(tx, t.id)).toEqual(t);
        expect(findTrackerByModuleKey(tx, 'finance')).toEqual(t);
        expect(findTrackerById(tx, 'missing')).toBeNull();
        expect(findTrackerByModuleKey(tx, 'gym')).toBeNull();
      });
    });

    it('updates privacy and bumps updated_at', () => {
      const t = runInTransaction((tx) =>
        insertTracker(tx, { primitive: 'count', name: 'Push-ups', privacy: 'private' }),
      );
      jest.useFakeTimers({ now: new Date(Date.parse(t.updatedAt) + 1000) });
      try {
        const updated = runInTransaction((tx) => updateTrackerPrivacy(tx, t.id, 'shareable'));
        expect(updated).toMatchObject({ id: t.id, privacy: 'shareable', createdAt: t.createdAt });
        expect(updated!.updatedAt > t.updatedAt).toBe(true);
      } finally {
        jest.useRealTimers();
      }
      expect(runInTransaction((tx) => updateTrackerPrivacy(tx, 'missing', 'shareable'))).toBeNull();
    });
  });

  describe('entry', () => {
    it('inserts, finds and lists live entries, excluding tombstones', () => {
      const trackerId = runInTransaction((tx) =>
        insertTracker(tx, { primitive: 'count', name: 'Water', privacy: 'private' }),
      ).id;
      const other = runInTransaction((tx) =>
        insertTracker(tx, { primitive: 'count', name: 'Tea', privacy: 'private' }),
      ).id;
      const [late, early, gone] = runInTransaction((tx) => [
        insertEntry(tx, { trackerId, occurredOn: '2026-12-02', value: 2 }),
        insertEntry(tx, { trackerId, occurredOn: '2026-12-01', value: 1, kind: 'k', subjectKey: 's', note: 'n' }),
        insertEntry(tx, { trackerId, occurredOn: '2026-12-01', value: 3 }),
      ]);
      runInTransaction((tx) => insertEntry(tx, { trackerId: other, occurredOn: '2026-12-01', value: 9 }));
      expect(late.id).toMatch(UUID_V7);
      expect(early).toMatchObject({ value: 1, kind: 'k', subjectKey: 's', note: 'n', deletedAt: null });

      db.update(entry).set({ deletedAt: '2026-12-02T00:00:00.000Z' }).where(eq(entry.id, gone.id)).run();

      runInTransaction((tx) => {
        expect(findEntryById(tx, early.id)).toEqual(early);
        expect(findEntryById(tx, gone.id)).toBeNull();
        expect(findEntryById(tx, 'missing')).toBeNull();
        expect(listEntriesByTracker(tx, trackerId).map((e) => e.id)).toEqual([early.id, late.id]);
      });
    });

    it('defaults optional fields to null', () => {
      const trackerId = runInTransaction((tx) =>
        insertTracker(tx, { primitive: 'nested', name: 'Gym', privacy: 'private' }),
      ).id;
      const e = runInTransaction((tx) => insertEntry(tx, { trackerId, occurredOn: '2026-12-01' }));
      expect(e).toMatchObject({ value: null, kind: null, subjectKey: null, note: null, deletedAt: null });
    });
  });

  describe('setting', () => {
    it('returns null for a missing key and upserts on the same row', () => {
      runInTransaction((tx) => {
        expect(getSettingValue(tx, 'core.theme')).toBeNull();
        upsertSetting(tx, 'core.theme', 'dark');
      });
      const [first] = db.select().from(setting).all();
      jest.useFakeTimers({ now: new Date(Date.parse(first.updatedAt) + 1000) });
      try {
        runInTransaction((tx) => upsertSetting(tx, 'core.theme', 'light'));
      } finally {
        jest.useRealTimers();
      }
      const rows = db.select().from(setting).all();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ id: first.id, value: 'light', createdAt: first.createdAt });
      expect(rows[0].updatedAt > first.updatedAt).toBe(true);
      expect(runInTransaction((tx) => getSettingValue(tx, 'core.theme'))).toBe('light');
    });
  });
});
