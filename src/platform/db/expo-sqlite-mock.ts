// Test-only stand-in for expo-sqlite's change events, for hooks built on ./live-query:
//   jest.mock('expo-sqlite', () => jest.requireActual('<path>/platform/db/expo-sqlite-mock'));
// then `emitDatabaseChange('entry')` after a write, as the native update hook would.
type ChangeListener = (event: {
  databaseName: string;
  databaseFilePath: string;
  tableName: string;
  rowId: number;
}) => void;

const listeners = new Set<ChangeListener>();

export function addDatabaseChangeListener(listener: ChangeListener) {
  listeners.add(listener);
  return { remove: () => listeners.delete(listener) };
}

/** Fires a change event for each table, as SQLite's update hook does after a write. */
export function emitDatabaseChange(...tableNames: string[]): void {
  for (const tableName of tableNames) {
    for (const listener of [...listeners])
      listener({ databaseName: 'main', databaseFilePath: ':memory:', tableName, rowId: 0 });
  }
}

/** The number of subscribed listeners (to prove hooks unsubscribe on unmount). */
export function databaseChangeListenerCount(): number {
  return listeners.size;
}
