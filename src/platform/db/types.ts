import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

/**
 * A drizzle database on a synchronous SQLite driver: expo-sqlite on device,
 * better-sqlite3 in jest. Schema-less here because platform/ never imports core (AD-2);
 * repositories pass their own tables to the query builder.
 */
export type AppDatabase = BaseSQLiteDatabase<'sync', unknown>;

/** The transaction handle passed to repositories and core operations (AD-16). */
export type Transaction = Parameters<Parameters<AppDatabase['transaction']>[0]>[0];

/** drizzle's migration journal (`drizzle/meta/_journal.json`). */
export interface MigrationJournal {
  entries: readonly { idx: number; when: number; tag: string; breakpoints: boolean }[];
}
