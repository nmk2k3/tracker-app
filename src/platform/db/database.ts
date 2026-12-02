import type { AppDatabase, Transaction } from './types';

let current: AppDatabase | null = null;
let starting: Promise<AppDatabase> | null = null;
// Opened and migrated, but its `init` step has not succeeded yet: reused on retry so a
// failed init never opens a second handle.
let opened: AppDatabase | null = null;

/**
 * The open, migrated database. Installed as soon as migrations succeed, before module
 * seeding (`init`) finishes, so seeding can use `runInTransaction`; nothing renders until
 * the gate is ready. Throws before the database is installed or after a failed `init`.
 */
export function getDatabase(): AppDatabase {
  if (!current) throw new Error('Database is not open: the startup gate has not finished.');
  return current;
}

/** Installs `db` as the app database (the startup gate, or a test). */
export function setDatabase(db: AppDatabase | null): void {
  current = db;
  opened = null;
}

/**
 * Runs `start` once, installs its database, then runs `init` (e.g. module seeding,
 * AD-18) with the database installed so it can use `runInTransaction`. Concurrent
 * callers share the attempt. If `start` or `init` fails, the database is uninstalled
 * and the error propagates; the next call retries (re-running `init` on the database
 * `start` already opened, or `start` itself if that is what failed).
 */
export function ensureDatabase(
  start: () => Promise<AppDatabase>,
  init?: () => void | Promise<void>,
): Promise<AppDatabase> {
  if (starting) return starting;
  if (current) return Promise.resolve(current);
  starting = (async () => {
    const db = opened ?? (await start());
    opened = db;
    current = db;
    try {
      await init?.();
    } catch (error) {
      current = null;
      throw error;
    }
    opened = null;
    return db;
  })().finally(() => {
    starting = null;
  });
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
