import { sql } from 'drizzle-orm';

import { ensureDatabase, getDatabase, runInTransaction, setDatabase } from './database';
import { createTestDatabase, type NodeDatabase } from './node';

const count = (db: NodeDatabase) =>
  db.all<{ n: number }>(sql`SELECT count(*) AS n FROM setting`)[0].n;

const insertSetting = (key: string) =>
  sql`INSERT INTO setting (id, key, value, created_at, updated_at) VALUES (${key}, ${key}, 'v', 'now', 'now')`;

describe('platform/db database', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = createTestDatabase();
  });

  afterEach(() => {
    db.$client.close();
    setDatabase(null);
  });

  it('gives each test a fresh migrated in-memory database', () => {
    expect(count(db)).toBe(0);
    expect(getDatabase()).toBe(db);
  });

  it('commits a transaction and returns its result', () => {
    const result = runInTransaction((tx) => {
      tx.run(insertSetting('a'));
      tx.run(insertSetting('b'));
      return 'done';
    });
    expect(result).toBe('done');
    expect(count(db)).toBe(2);
  });

  it('rolls the whole transaction back when it throws', () => {
    expect(() =>
      runInTransaction((tx) => {
        tx.run(insertSetting('a'));
        tx.run(insertSetting('a')); // unique setting.key
      }),
    ).toThrow();
    expect(count(db)).toBe(0);
  });

  it('throws before a database is installed', () => {
    setDatabase(null);
    expect(() => getDatabase()).toThrow('Database is not open');
    expect(() => runInTransaction(() => 1)).toThrow('Database is not open');
  });
});

describe('ensureDatabase', () => {
  afterEach(() => setDatabase(null));

  it('shares one in-flight start between concurrent callers and then reuses the result', async () => {
    const db = {} as NodeDatabase;
    const start = jest.fn(() => Promise.resolve(db));
    const [a, b] = await Promise.all([ensureDatabase(start), ensureDatabase(start)]);
    expect(a).toBe(db);
    expect(b).toBe(db);
    await expect(ensureDatabase(start)).resolves.toBe(db);
    expect(start).toHaveBeenCalledTimes(1);
    expect(getDatabase()).toBe(db);
  });

  it('starts over after a failure', async () => {
    const db = {} as NodeDatabase;
    const start = jest.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(db);
    await expect(ensureDatabase(start)).rejects.toThrow('boom');
    expect(() => getDatabase()).toThrow();
    await expect(ensureDatabase(start)).resolves.toBe(db);
    expect(start).toHaveBeenCalledTimes(2);
  });
});
