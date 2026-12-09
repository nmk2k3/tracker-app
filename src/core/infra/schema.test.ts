// Core tables (AD-3, AD-8) on the real migrations, via the Node test driver.
import { eq, sql } from 'drizzle-orm';

import { newId, nowIso } from '../../platform/db';
import { setDatabase } from '../../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../../platform/db/node';
import { entry, setting, tracker } from './schema';

const stamps = () => ({ createdAt: nowIso(), updatedAt: nowIso() });

function insertTracker(db: NodeDatabase, values: Partial<typeof tracker.$inferInsert> = {}) {
  const row = {
    id: newId(),
    primitive: 'amount',
    name: 'Finance',
    privacy: 'private' as const,
    ...stamps(),
    ...values,
  };
  db.insert(tracker).values(row).run();
  return row;
}

describe('core schema', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = createTestDatabase();
  });

  afterEach(() => {
    db.$client.close();
    setDatabase(null);
  });

  it('stores a tracker with defaults for settings and privacy_locked', () => {
    const { id } = insertTracker(db);
    const [row] = db.select().from(tracker).where(eq(tracker.id, id)).all();
    expect(row).toMatchObject({ settings: '{}', privacyLocked: false, moduleKey: null });
  });

  it('keeps tracker.module_key unique but allows many data-only trackers', () => {
    insertTracker(db);
    insertTracker(db);
    insertTracker(db, { moduleKey: 'finance' });
    expect(() => insertTracker(db, { moduleKey: 'finance' })).toThrow(/UNIQUE/);
  });

  it('stores an entry with nullable value, kind, subject_key, note and deleted_at', () => {
    const { id: trackerId } = insertTracker(db);
    db.insert(entry)
      .values({ id: newId(), trackerId, occurredOn: '2026-12-01', ...stamps() })
      .run();
    const [row] = db.select().from(entry).all();
    expect(row).toMatchObject({
      trackerId,
      occurredOn: '2026-12-01',
      value: null,
      kind: null,
      subjectKey: null,
      note: null,
      deletedAt: null,
    });
  });

  it('rejects an entry for a tracker that does not exist', () => {
    expect(() =>
      db
        .insert(entry)
        .values({ id: newId(), trackerId: 'missing', occurredOn: '2026-12-01', ...stamps() })
        .run(),
    ).toThrow(/FOREIGN KEY/);
  });

  it('indexes entry(tracker_id, occurred_on)', () => {
    const columns = db.all<{ name: string }>(sql`SELECT name FROM pragma_index_info('entry_tracker_occurred_on_idx')`);
    expect(columns.map((c) => c.name)).toEqual(['tracker_id', 'occurred_on']);
  });

  it('keeps setting.key unique', () => {
    db.insert(setting)
      .values({ id: newId(), key: 'core.language', value: 'vi', ...stamps() })
      .run();
    expect(() =>
      db
        .insert(setting)
        .values({ id: newId(), key: 'core.language', value: 'en', ...stamps() })
        .run(),
    ).toThrow(/UNIQUE/);
  });

  it('has UUIDv7 text keys and created_at/updated_at on every core table', () => {
    for (const table of ['tracker', 'entry', 'setting']) {
      const columns = db.all<{ name: string; type: string; pk: number; notnull: number }>(
        sql`SELECT name, type, pk, "notnull" FROM pragma_table_info(${table})`,
      );
      expect(columns).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'id', type: 'TEXT', pk: 1 }),
          expect.objectContaining({ name: 'created_at', type: 'TEXT', notnull: 1 }),
          expect.objectContaining({ name: 'updated_at', type: 'TEXT', notnull: 1 }),
        ]),
      );
    }
  });
});
