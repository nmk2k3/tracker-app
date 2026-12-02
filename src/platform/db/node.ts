/// <reference types="node" />
// Node driver for jest: better-sqlite3 + drizzle with the real drizzle/ migrations (TC-2).
// Dev-only: never imported by app code, so it is never bundled.
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { setDatabase } from './database';
import { startDatabase, type StartupAdapter } from './startup';
import type { MigrationJournal } from './types';

export const MIGRATIONS_FOLDER = path.resolve(__dirname, '../../../drizzle');

export type NodeDatabase = BetterSQLite3Database & { $client: Database.Database };

export function readJournal(migrationsFolder: string = MIGRATIONS_FOLDER): MigrationJournal {
  return JSON.parse(readFileSync(path.join(migrationsFolder, 'meta', '_journal.json'), 'utf8'));
}

export function openNodeDatabase(file: string): NodeDatabase {
  const client = new Database(file);
  client.pragma('foreign_keys = ON');
  return drizzle(client);
}

/** A fresh in-memory database with every real migration applied, not installed. */
export function openMigratedTestDatabase(migrationsFolder: string = MIGRATIONS_FOLDER): NodeDatabase {
  const db = openNodeDatabase(':memory:');
  migrate(db, { migrationsFolder });
  return db;
}

/**
 * A fresh in-memory database with every real migration applied, installed as the app
 * database so `runInTransaction` uses it. Call per test; `close()` when done.
 */
export function createTestDatabase(migrationsFolder: string = MIGRATIONS_FOLDER): NodeDatabase {
  const db = openMigratedTestDatabase(migrationsFolder);
  setDatabase(db);
  return db;
}

export interface NodeStartupOptions {
  file: string;
  backupFile?: string;
  migrationsFolder?: string;
  excludeFromBackup?: () => Promise<void>;
}

/** The startup routine on a database file, for upgrade and fault-injection tests. */
export function createNodeStartupAdapter({
  file,
  backupFile = `${file}.bak`,
  migrationsFolder = MIGRATIONS_FOLDER,
  excludeFromBackup = async () => {},
}: NodeStartupOptions): StartupAdapter<NodeDatabase> {
  return {
    journal: readJournal(migrationsFolder),
    excludeFromBackup,
    open: () => openNodeDatabase(file),
    backup: async (db) => {
      await db.$client.backup(backupFile);
    },
    migrate: (db) => migrate(db, { migrationsFolder }),
    close: (db) => db.$client.close(),
  };
}

export function startNodeDatabase(options: NodeStartupOptions) {
  return startDatabase(createNodeStartupAdapter(options));
}
