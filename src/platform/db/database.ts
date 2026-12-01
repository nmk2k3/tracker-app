import type { AppDatabase, Transaction } from './types';

let current: AppDatabase | null = null;
let starting: Promise<AppDatabase> | null = null;

/** The open, migrated database. Throws before the startup gate has finished. */
export function getDatabase(): AppDatabase {
  if (!current) throw new Error('Database is not open: the startup gate has not finished.');
  return current;
}

/** Installs `db` as the app database (the startup gate, or a test). */
export function setDatabase(db: AppDatabase | null): void {
  current = db;
}

/**
 * Runs `start` once and installs its database. Concurrent callers share the attempt;
 * after a failure the next call starts over (retry).
 */
export function ensureDatabase(start: () => Promise<AppDatabase>): Promise<AppDatabase> {
  if (current) return Promise.resolve(current);
  if (!starting) {
    starting = start()
      .then((db) => {
        current = db;
        return db;
      })
      .finally(() => {
        starting = null;
      });
  }
  return starting;
}

/**
 * Runs `fn` in one transaction on the app database and returns its result (AD-16).
 * Only `app/` commands call this, once per command; `fn` must be synchronous.
 * A throw rolls the transaction back and propagates.
 */
export function runInTransaction<T>(fn: (tx: Transaction) => T): T {
  return getDatabase().transaction(fn);
}
