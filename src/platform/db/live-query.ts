// Live reads for module query hooks (AD-9, AD-14): drizzle's `useLiveQuery`, which re-runs
// a query whenever its FROM table changes (expo-sqlite's change listener; the database is
// opened with `enableChangeListener`). Imported by path, not from ./index, so modules that
// only run commands never load expo-sqlite. In Jest, mock `expo-sqlite` with
// ./expo-sqlite-mock and fire `emitDatabaseChange(table)` after a write.
import { useLiveQuery as useDrizzleLiveQuery } from 'drizzle-orm/expo-sqlite/query';
import { useEffect, useState } from 'react';

type LiveQueryable = Parameters<typeof useDrizzleLiveQuery>[0];

export type LiveQueryResult<T> = {
  /** The latest rows. The first render already has them (read synchronously on mount). */
  data: T;
  /** False only while no read has landed (the synchronous first read failed), so a screen can tell "none" from "not yet". */
  loaded: boolean;
  error: Error | undefined;
};

/**
 * Runs `query` now and again on every change to its FROM table. Build the query once per
 * mount (e.g. with `useMemo`) and list anything it depends on in `deps`. Joined tables do
 * not trigger a re-run: pick the FROM table the query must follow.
 */
export function useLiveQuery<T extends LiveQueryable>(query: T, deps: unknown[] = []): LiveQueryResult<Awaited<T>> {
  // drizzle's first read lands a tick after mount. The SQLite driver is synchronous, so read
  // once during the first render as well: a sheet that sizes itself to its content (Android
  // formSheet `fitToContents`) then measures the rows, not an empty first frame. A failing
  // read is left to drizzle, which reports it through `error`.
  const [first] = useState(() => {
    try {
      return (query as unknown as { all?: () => Awaited<T> }).all?.();
    } catch {
      return undefined;
    }
  });
  const { data, error, updatedAt } = useDrizzleLiveQuery(query, deps);
  useEffect(() => {
    if (__DEV__ && error) console.error('Live query failed', error);
  }, [error]);
  const landed = updatedAt !== undefined;
  return { data: landed || first === undefined ? data : first, loaded: landed || first !== undefined, error };
}
