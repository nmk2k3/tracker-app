// I/O matrix of the startup routine (AD-19) on real database files with the Node driver
// (TEA P0-001, P0-002): fresh install, up to date, pending migration, failing migration.
import { sql } from 'drizzle-orm';
import { existsSync } from 'node:fs';
import path from 'node:path';

import { createNodeStartupAdapter, openNodeDatabase, startNodeDatabase, type NodeDatabase } from './node';
import { startDatabase } from './startup';
import { dumpDatabase, extendMigrations, makeTempDir } from './test-helpers';

const NEW_COLUMN = { tag: '0001_add_entry_mood', sql: 'ALTER TABLE `entry` ADD `mood` text;' };
// Fault injection: the first statement succeeds, the second fails, so a non-atomic
// migrator would leave a half-migrated schema behind.
const BROKEN = {
  tag: '0001_broken',
  sql: 'ALTER TABLE `entry` ADD `mood` text;\n--> statement-breakpoint\nALTER TABLE `missing_table` ADD `x` text;',
};

function seedRows(db: NodeDatabase) {
  db.run(sql`INSERT INTO tracker (id, primitive, name, privacy, created_at, updated_at)
    VALUES ('t1', 'amount', 'Finance', 'private', '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z')`);
  db.run(sql`INSERT INTO entry (id, tracker_id, occurred_on, value, kind, created_at, updated_at)
    VALUES ('e1', 't1', '2026-12-01', 35000, 'expense', '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z')`);
}

describe('startDatabase', () => {
  let dir: string;
  let cleanup: () => void;
  let file: string;
  let bak: string;
  const opened: NodeDatabase[] = [];

  beforeEach(() => {
    ({ dir, cleanup } = makeTempDir());
    file = path.join(dir, 'trabit.db');
    bak = path.join(dir, 'trabit.db.bak');
  });

  afterEach(() => {
    for (const db of opened.splice(0)) if (db.$client.open) db.$client.close();
    cleanup();
  });

  async function start(migrationsFolder?: string) {
    const result = await startNodeDatabase({ file, backupFile: bak, migrationsFolder });
    opened.push(result.db);
    return result;
  }

  // An existing install at the current (real) schema, with user rows, closed.
  async function existingInstall() {
    const { db } = await start();
    seedRows(db);
    db.$client.close();
    return dumpDatabase(file);
  }

  it('fresh install: migrates and writes no backup', async () => {
    const { db, status } = await start();
    expect(status).toBe('fresh');
    expect(existsSync(bak)).toBe(false);
    seedRows(db); // the schema is in place
    expect(db.all(sql`SELECT id FROM entry`)).toEqual([{ id: 'e1' }]);
  });

  it('up to date: neither backs up nor migrates', async () => {
    const before = await existingInstall();
    const adapter = createNodeStartupAdapter({ file, backupFile: bak });
    const backup = jest.spyOn(adapter, 'backup');
    const migrate = jest.spyOn(adapter, 'migrate');
    const { db, status } = await startDatabase(adapter);
    opened.push(db);

    expect(status).toBe('current');
    expect(backup).not.toHaveBeenCalled();
    expect(migrate).not.toHaveBeenCalled();
    expect(existsSync(bak)).toBe(false);
    db.$client.close();
    expect(dumpDatabase(file)).toEqual(before);
  });

  it('pending migration: backs up the pre-migration database, then migrates and keeps rows', async () => {
    const before = await existingInstall();
    const { db, status } = await start(extendMigrations(dir, [NEW_COLUMN]));

    expect(status).toBe('pending');
    expect(dumpDatabase(bak)).toEqual(before);
    expect(db.all(sql`SELECT id, value, mood FROM entry`)).toEqual([{ id: 'e1', value: 35000, mood: null }]);
    expect(db.all(sql`SELECT id FROM tracker`)).toEqual([{ id: 't1' }]);
  });

  it('pending migration: keeps exactly one backup copy, replacing the previous one', async () => {
    await existingInstall();
    const first = await start(extendMigrations(dir, [NEW_COLUMN]));
    first.db.run(sql`UPDATE entry SET mood = 'ok'`);
    first.db.$client.close();
    const beforeSecond = dumpDatabase(file);

    const second = { tag: '0002_add_entry_place', sql: 'ALTER TABLE `entry` ADD `place` text;' };
    const { cleanup: cleanupMore, dir: moreDir } = makeTempDir();
    try {
      await start(extendMigrations(moreDir, [NEW_COLUMN, second]));
    } finally {
      cleanupMore();
    }
    expect(dumpDatabase(bak)).toEqual(beforeSecond);
  });

  it('failing migration: backs up, rejects, leaves the pre-migration schema and rows, and retry re-runs', async () => {
    const before = await existingInstall();
    const brokenDir = makeTempDir();
    try {
      await expect(start(extendMigrations(brokenDir.dir, [BROKEN]))).rejects.toThrow();
    } finally {
      brokenDir.cleanup();
    }

    expect(dumpDatabase(bak)).toEqual(before);
    // drizzle applies the pending set in one transaction: no half-migrated schema.
    const after = dumpDatabase(file);
    expect(after.schema).toEqual(before.schema);
    expect(after.rows).toEqual(before.rows);

    // Retry (here with a fixed migration) runs the whole routine again.
    const { db, status } = await start(extendMigrations(dir, [NEW_COLUMN]));
    expect(status).toBe('pending');
    expect(db.all(sql`SELECT id, mood FROM entry`)).toEqual([{ id: 'e1', mood: null }]);
  });

  it('closes the handle when a step fails', async () => {
    const adapter = createNodeStartupAdapter({ file, backupFile: bak });
    adapter.migrate = () => {
      throw new Error('injected');
    };
    const close = jest.spyOn(adapter, 'close');
    await expect(startDatabase(adapter)).rejects.toThrow('injected');
    expect(close).toHaveBeenCalledTimes(1);
    expect(close.mock.calls[0][0].$client.open).toBe(false);
  });

  it('excludes the database directory from backup before opening the database (AD-20)', async () => {
    const order: string[] = [];
    const adapter = createNodeStartupAdapter({
      file,
      backupFile: bak,
      excludeFromBackup: async () => {
        order.push(`exclude (db exists: ${existsSync(file)})`);
      },
    });
    const open = adapter.open;
    adapter.open = () => {
      order.push('open');
      return open();
    };
    const { db } = await startDatabase(adapter);
    opened.push(db);
    expect(order).toEqual(['exclude (db exists: false)', 'open']);
  });

  it('does not open the database when the backup exclusion fails', async () => {
    const adapter = createNodeStartupAdapter({
      file,
      excludeFromBackup: () => Promise.reject(new Error('no exclusion')),
    });
    const open = jest.spyOn(adapter, 'open');
    await expect(startDatabase(adapter)).rejects.toThrow('no exclusion');
    expect(open).not.toHaveBeenCalled();
    expect(existsSync(file)).toBe(false);
  });

  it('opens connections with foreign keys enforced', () => {
    const db = openNodeDatabase(':memory:');
    opened.push(db);
    expect(db.$client.pragma('foreign_keys', { simple: true })).toBe(1);
  });
});
