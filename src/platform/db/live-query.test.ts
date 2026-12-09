// The live-query wrapper (AD-9): reads once, re-reads when its FROM table changes, reports
// whether a read landed (the first one synchronously, on mount), and unsubscribes on unmount.
import { act, renderHook } from '@testing-library/react-native';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { setDatabase } from './database';
import { databaseChangeListenerCount, emitDatabaseChange } from './expo-sqlite-mock';
import { useLiveQuery } from './live-query';
import { openNodeDatabase, type NodeDatabase } from './node';

jest.mock('expo-sqlite', () => jest.requireActual('./expo-sqlite-mock'));

const note = sqliteTable('note', { id: integer('id').primaryKey(), body: text('body').notNull() });

describe('useLiveQuery', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = openNodeDatabase(':memory:');
    db.$client.exec('CREATE TABLE note (id INTEGER PRIMARY KEY, body TEXT NOT NULL); CREATE TABLE other (id INTEGER)');
  });

  afterEach(() => {
    db.$client.close();
    setDatabase(null);
  });

  it('reads once, then again only when its own table changes', async () => {
    const query = db.select().from(note);
    const { result, unmount } = await renderHook(() => useLiveQuery(query));
    expect(result.current.loaded).toBe(true);
    expect(result.current.data).toEqual([]);

    db.insert(note).values({ id: 1, body: 'phở' }).run();
    await act(async () => emitDatabaseChange('other'));
    expect(result.current.data).toEqual([]);
    await act(async () => emitDatabaseChange('note'));
    expect(result.current.data).toEqual([{ id: 1, body: 'phở' }]);
    expect(result.current.error).toBeUndefined();

    expect(databaseChangeListenerCount()).toBe(1);
    await act(async () => unmount());
    expect(databaseChangeListenerCount()).toBe(0);
  });

  it('has the rows on its very first render', async () => {
    db.insert(note).values({ id: 1, body: 'phở' }).run();
    const query = db.select().from(note);
    let first: ReturnType<typeof useLiveQuery<typeof query>> | undefined;
    await renderHook(() => {
      const value = useLiveQuery(query);
      first ??= value;
      return value;
    });
    expect(first).toMatchObject({ loaded: true, data: [{ id: 1, body: 'phở' }] });
  });

  it('reports a failing query', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const query = db.select().from(note);
    db.$client.exec('DROP TABLE note');
    const { result } = await renderHook(() => useLiveQuery(query));
    expect(result.current.error?.message).toMatch(/no such table/);
    expect(result.current.loaded).toBe(false);
    expect(consoleError).toHaveBeenCalledWith(
      'Live query failed',
      expect.objectContaining({ message: expect.stringMatching(/no such table/) }),
    );
    consoleError.mockRestore();
  });
});
