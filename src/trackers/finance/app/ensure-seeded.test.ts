// Finance seeding on the real migrations (AD-18): the tracker and the default categories,
// idempotent by key; and the tracker's locked privacy (AD-15, TEA P1-005).
import { setTrackerPrivacy } from '../../../core/app/tracker-commands';
import { runInTransaction } from '../../../platform/db';
import { setDatabase } from '../../../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../../../platform/db/node';
import { DEFAULT_CATEGORIES } from '../domain/category';
import { ensureSeeded, seedFinance } from './ensure-seeded';

type TrackerRow = {
  id: string;
  module_key: string | null;
  primitive: string;
  privacy: string;
  privacy_locked: number;
  updated_at: string;
};
const trackerRows = (db: NodeDatabase) => db.$client.prepare('SELECT * FROM tracker').all() as TrackerRow[];
type CategoryRow = {
  id: string;
  key: string | null;
  label: string | null;
  kind: string;
  icon: string;
  archived_at: string | null;
  deleted_at: string | null;
};
const categoryRows = (db: NodeDatabase) =>
  db.$client.prepare('SELECT * FROM fin_category ORDER BY rowid').all() as CategoryRow[];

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

  it('creates nothing but the tracker and the default categories: no wallet, entry or setting', () => {
    seedFinance();
    const tables = db.$client
      .prepare(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%' AND name NOT IN ('tracker', 'fin_category')`,
      )
      .all() as { name: string }[];
    expect(tables.map((t) => t.name)).toEqual(expect.arrayContaining(['fin_wallet', 'fin_entry', 'entry', 'setting']));
    for (const { name } of tables) {
      expect(db.$client.prepare(`SELECT count(*) AS n FROM "${name}"`).get()).toEqual({ n: 0 });
    }
  });

  it('seeds the eight default categories by key, with i18n labels, once (FR8)', () => {
    seedFinance();
    seedFinance();
    runInTransaction(ensureSeeded);
    expect(categoryRows(db)).toEqual(
      DEFAULT_CATEGORIES.map(({ key, kind, icon }) =>
        expect.objectContaining({ key, kind, icon, label: null, archived_at: null, deleted_at: null }),
      ),
    );
    expect(categoryRows(db).map((c) => c.key)).toEqual([
      'food',
      'transport',
      'shopping',
      'bills',
      'entertainment',
      'salary',
      'other',
      'other_income',
    ]);
    expect(categoryRows(db).find((c) => c.key === 'salary')?.kind).toBe('income');
    expect(categoryRows(db).find((c) => c.key === 'other')?.kind).toBe('expense');
    expect(categoryRows(db).find((c) => c.key === 'other_income')?.kind).toBe('income');
  });

  it('restores only a missing default and leaves a renamed one alone', () => {
    seedFinance();
    db.$client.prepare(`UPDATE fin_category SET label = 'Cơm' WHERE key = 'food'`).run();
    db.$client.prepare(`UPDATE fin_category SET deleted_at = '2026-12-06T00:00:00.000Z' WHERE key = 'other'`).run();
    const before = categoryRows(db).filter((c) => c.deleted_at === null);
    seedFinance();
    const live = categoryRows(db).filter((c) => c.deleted_at === null);
    expect(live).toHaveLength(8);
    expect(live).toEqual(expect.arrayContaining(before));
    expect(live.find((c) => c.key === 'food')?.label).toBe('Cơm');
    expect(live.find((c) => c.key === 'other')?.id).not.toBe(categoryRows(db).find((c) => c.deleted_at !== null)?.id);
  });

  it('the database rejects a category kind other than income or expense', () => {
    expect(() =>
      db.$client
        .prepare(
          `INSERT INTO fin_category (id, kind, icon, created_at, updated_at) VALUES ('x', 'transfer', 'tag', 'x', 'x')`,
        )
        .run(),
    ).toThrow(/CHECK constraint/);
  });

  it('keeps a key unique among live categories', () => {
    seedFinance();
    expect(() =>
      db.$client
        .prepare(
          `INSERT INTO fin_category (id, key, kind, icon, created_at, updated_at) VALUES ('x', 'food', 'expense', 'tag', 'x', 'x')`,
        )
        .run(),
    ).toThrow(/UNIQUE/);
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
