// Device driver: expo-sqlite + drizzle (AD-16, AD-19, AD-20).
import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { backupDatabaseSync, defaultDatabaseDirectory, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import migrations from '../../../drizzle/migrations';
import { excludeDirectoryFromBackup } from '../../../modules/backup-exclusion';
import { startDatabase, type StartupAdapter } from './startup';
import type { AppDatabase } from './types';

export const DATABASE_NAME = 'trabit.db';
export const BACKUP_NAME = `${DATABASE_NAME}.bak`;

type ExpoDatabase = ExpoSQLiteDatabase & { $client: SQLiteDatabase };

export function createExpoStartupAdapter(): StartupAdapter<ExpoDatabase> {
  return {
    journal: migrations.journal,
    excludeFromBackup: () => excludeDirectoryFromBackup(defaultDatabaseDirectory),
    open() {
      const client = openDatabaseSync(DATABASE_NAME, { enableChangeListener: true });
      client.execSync('PRAGMA foreign_keys = ON');
      return drizzle(client);
    },
    backup(db) {
      const dest = openDatabaseSync(BACKUP_NAME);
      try {
        backupDatabaseSync({ sourceDatabase: db.$client, destDatabase: dest });
      } finally {
        dest.closeSync();
      }
    },
    migrate: (db) => migrate(db, migrations),
    close: (db) => db.$client.closeSync(),
  };
}

/** The app's startup routine: exclude from backup, open `trabit.db`, back up if pending, migrate. */
export async function startAppDatabase(): Promise<AppDatabase> {
  const { db } = await startDatabase(createExpoStartupAdapter());
  return db;
}
