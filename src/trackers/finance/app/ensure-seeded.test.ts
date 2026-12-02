// Finance seeding on the real migrations (AD-18) and its locked privacy (AD-15, TEA P1-005).
import { setTrackerPrivacy } from '../../../core/app/tracker-commands';
import { runInTransaction } from '../../../platform/db';
import { setDatabase } from '../../../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../../../platform/db/node';
import { ensureSeeded, seedFinance } from './ensure-seeded';

type TrackerRow = { id: string; module_key: string | null; primitive: string; privacy: string; privacy_locked: number; updated_at: string };
const trackerRows = (db: NodeDatabase) => db.$client.prepare('SELECT * FROM tracker').all() as TrackerRow[];

describe('finance seeding', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = createTestDatabase();
  });

  afterEach(() => {
    db.$client.close();
    setDatabase(null);
  });

  it('creates exactly one locked, private amount tracker, with the same id on every run', () => {
    const first = runInTransaction(ensureSeeded);
    const second = runInTransaction(ensureSeeded);
    const third = seedFinance();
    expect(second.id).toBe(first.id);
    expect(third.id).toBe(first.id);
    expect(trackerRows(db)).toEqual([
      expect.objectContaining({
        id: first.id,
        module_key: 'finance',
        primitive: 'amount',
        privacy: 'private',
        privacy_locked: 1,
      }),
    ]);
  });

  it('creates nothing but the tracker', () => {
    seedFinance();
    const tables = db.$client
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%' AND name <> 'tracker'`)
      .all() as { name: string }[];
    for (const { name } of tables) {
      expect(db.$client.prepare(`SELECT count(*) AS n FROM "${name}"`).get()).toEqual({ n: 0 });
    }
  });

  it('rejects any privacy change on the seeded finance tracker (TEA P1-005)', () => {
    const finance = seedFinance();
    expect(setTrackerPrivacy(finance.id, 'shareable')).toEqual({ ok: false, code: 'core.trackerPrivacyLocked' });
    const before = trackerRows(db);
    expect(setTrackerPrivacy(finance.id, 'private')).toEqual({ ok: false, code: 'core.trackerPrivacyLocked' });
    expect(trackerRows(db)).toEqual(before);
    expect(before).toEqual([expect.objectContaining({ privacy: 'private', updated_at: finance.updatedAt })]);
  });
});
