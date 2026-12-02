import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import { readMigrationStatus } from './migration-status';
import { MIGRATIONS_FOLDER, openNodeDatabase, readJournal, type NodeDatabase } from './node';
import type { MigrationJournal } from './types';

const journal = readJournal();
const latest = Math.max(...journal.entries.map((e) => e.when));
const withNewerEntry: MigrationJournal = {
  entries: [...journal.entries, { idx: 99, when: latest + 1, tag: '9999_next', breakpoints: true }],
};

describe('readMigrationStatus', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = openNodeDatabase(':memory:');
  });

  afterEach(() => db.$client.close());

  it('is fresh on an empty database', () => {
    expect(readMigrationStatus(db, journal)).toBe('fresh');
  });

  it('is fresh when only an empty migrations table exists (an earlier fresh install failed)', () => {
    db.run(sql`CREATE TABLE __drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at numeric)`);
    expect(readMigrationStatus(db, journal)).toBe('fresh');
  });

  it('is current once every journal entry is applied', () => {
    migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    expect(readMigrationStatus(db, journal)).toBe('current');
  });

  it('is pending when the journal has a newer entry than the latest applied one', () => {
    migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    expect(readMigrationStatus(db, withNewerEntry)).toBe('pending');
  });

  it('is pending when user tables exist without a migrations table', () => {
    db.run(sql`CREATE TABLE legacy (id text)`);
    expect(readMigrationStatus(db, journal)).toBe('pending');
  });

  it('is pending when user tables exist and no migration was recorded', () => {
    db.run(sql`CREATE TABLE legacy (id text)`);
    db.run(sql`CREATE TABLE __drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at numeric)`);
    expect(readMigrationStatus(db, journal)).toBe('pending');
    expect(readMigrationStatus(db, { entries: [] })).toBe('current');
  });
});
