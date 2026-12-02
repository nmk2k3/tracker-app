import { readMigrationStatus, type MigrationStatus } from './migration-status';
import type { AppDatabase, MigrationJournal } from './types';

/** The driver-specific steps of the startup routine (AD-19, AD-20). */
export interface StartupAdapter<TDb extends AppDatabase = AppDatabase> {
  journal: MigrationJournal;
  /** Excludes the SQLite directory from OS backup (AD-20). Runs before the first open. */
  excludeFromBackup(): Promise<void>;
  open(): TDb;
  /** Copies the database to its single `.bak` copy, replacing any previous one. */
  backup(db: TDb): Promise<void> | void;
  migrate(db: TDb): Promise<void> | void;
  close(db: TDb): void;
}

export interface StartupResult<TDb extends AppDatabase> {
  db: TDb;
  status: MigrationStatus;
}

/**
 * exclude → open → back up if a migration is pending → migrate. The handle is created
 * here, never at module scope, so the backup exclusion always precedes the first open.
 * On failure the handle is closed and the error rethrown; drizzle runs all pending
 * migrations in one transaction, so a failure leaves the pre-migration schema in place.
 */
export async function startDatabase<TDb extends AppDatabase>(
  adapter: StartupAdapter<TDb>,
): Promise<StartupResult<TDb>> {
  await adapter.excludeFromBackup();
  const db = adapter.open();
  try {
    const status = readMigrationStatus(db, adapter.journal);
    if (status === 'pending') await adapter.backup(db);
    if (status !== 'current') await adapter.migrate(db);
    return { db, status };
  } catch (error) {
    adapter.close(db);
    throw error;
  }
}
