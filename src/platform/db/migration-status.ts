import { sql } from 'drizzle-orm';

import type { AppDatabase, MigrationJournal } from './types';

const MIGRATIONS_TABLE = '__drizzle_migrations';

/**
 * - `fresh`: no user tables yet (new install); migrate, nothing to back up.
 * - `pending`: user data exists and at least one journal entry is not applied; back up, then migrate.
 * - `current`: every journal entry is applied; neither back up nor migrate.
 */
export type MigrationStatus = 'fresh' | 'pending' | 'current';

/**
 * drizzle stores each applied journal entry's `when` in `__drizzle_migrations.created_at`
 * and applies every entry whose `when` is greater than the latest stored one.
 */
export function readMigrationStatus(db: AppDatabase, journal: MigrationJournal): MigrationStatus {
  const tables = db
    .all<{ name: string }>(sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)
    .map((row) => row.name);
  const userTables = tables.filter((name) => name !== MIGRATIONS_TABLE);
  if (userTables.length === 0) return 'fresh';
  if (!tables.includes(MIGRATIONS_TABLE)) return 'pending';

  const [row] = db.all<{ applied: number | string | null }>(
    sql`SELECT max(created_at) AS applied FROM ${sql.identifier(MIGRATIONS_TABLE)}`,
  );
  const applied = row?.applied == null ? null : Number(row.applied);
  const latest = Math.max(...journal.entries.map((entry) => entry.when));
  if (applied === null) return journal.entries.length > 0 ? 'pending' : 'current';
  return latest > applied ? 'pending' : 'current';
}
