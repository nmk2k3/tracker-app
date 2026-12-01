// Upgrade harness (AD-19, TEA P0-002): every released schema in drizzle/fixtures/*.db, plus
// an empty database, must migrate to the current schema with its rows kept. Released
// fixtures arrive with Story 6.1; until then only empty → current runs.
import { sql } from 'drizzle-orm';
import { copyFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { MIGRATIONS_FOLDER, readJournal, startNodeDatabase } from './node';
import { dumpDatabase, makeTempDir } from './test-helpers';

const FIXTURES = path.join(MIGRATIONS_FOLDER, 'fixtures');
const fixtures = readdirSync(FIXTURES).filter((name) => name.endsWith('.db'));
const journal = readJournal();

describe('migration upgrade harness', () => {
  let temp: ReturnType<typeof makeTempDir>;

  beforeEach(() => {
    temp = makeTempDir();
  });

  afterEach(() => temp.cleanup());

  function appliedMigrations(file: string) {
    return dumpDatabase(file).rows.__drizzle_migrations.map((row) => Number((row as { created_at: number }).created_at));
  }

  it('migrates an empty database to the current schema', async () => {
    const file = path.join(temp.dir, 'trabit.db');
    const { db, status } = await startNodeDatabase({ file });
    expect(status).toBe('fresh');
    const tables = db
      .all<{ name: string }>(sql`SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name`)
      .map((row) => row.name);
    expect(tables).toEqual(expect.arrayContaining(['entry', 'setting', 'tracker']));
    db.$client.close();
    expect(appliedMigrations(file)).toEqual(journal.entries.map((entry) => entry.when));
  });

  if (fixtures.length > 0) {
    it.each(fixtures)('migrates released schema %s to the current schema and keeps its rows', async (name) => {
      const file = path.join(temp.dir, name);
      copyFileSync(path.join(FIXTURES, name), file);
      const before = dumpDatabase(file);
      const { db } = await startNodeDatabase({ file });
      db.$client.close();

      const after = dumpDatabase(file);
      expect(appliedMigrations(file)).toEqual(
        expect.arrayContaining(journal.entries.map((entry) => entry.when)),
      );
      for (const [table, rows] of Object.entries(before.rows)) {
        if (table !== '__drizzle_migrations') expect(after.rows[table]).toHaveLength(rows.length);
      }
    });
  }
});
