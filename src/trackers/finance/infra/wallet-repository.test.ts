// Wallet repository on the real migrations (AD-17): tombstoned wallets are never read.
import { eq } from 'drizzle-orm';

import { runInTransaction } from '../../../platform/db';
import { setDatabase } from '../../../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../../../platform/db/node';
import { findWalletByKey, insertWallet, listWallets } from './wallet-repository';
import { finWallet } from './schema';

describe('wallet repository', () => {
  let db: NodeDatabase;

  beforeEach(() => {
    db = createTestDatabase();
  });

  afterEach(() => {
    db.$client.close();
    setDatabase(null);
  });

  const add = (key: string | null, name: string | null) =>
    runInTransaction((tx) => insertWallet(tx, { key, name, type: 'cash', openingBalance: 0, startDate: '2026-12-03' }));

  it('inserts with a UUIDv7 id and timestamps, and reads live wallets oldest first', () => {
    const cash = add('cash', null);
    const bank = add(null, 'Bank');
    expect(cash.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/);
    expect(cash.createdAt).toBe(cash.updatedAt);
    expect(runInTransaction((tx) => listWallets(tx)).map((w) => w.id)).toEqual([cash.id, bank.id]);
    expect(runInTransaction((tx) => findWalletByKey(tx, 'cash'))).toEqual(cash);
    expect(runInTransaction((tx) => findWalletByKey(tx, 'missing'))).toBeNull();
  });

  it('excludes tombstoned wallets', () => {
    const cash = add('cash', null);
    db.update(finWallet).set({ deletedAt: '2026-12-03T00:00:00.000Z' }).where(eq(finWallet.id, cash.id)).run();
    expect(runInTransaction((tx) => listWallets(tx))).toEqual([]);
    expect(runInTransaction((tx) => findWalletByKey(tx, 'cash'))).toBeNull();
  });

  it('keeps the key unique among live wallets', () => {
    add('cash', null);
    expect(() => add('cash', null)).toThrow(/UNIQUE/);
  });

  it('a tombstoned cash wallet does not block a new one', () => {
    const old = add('cash', null);
    db.update(finWallet).set({ deletedAt: '2026-12-03T00:00:00.000Z' }).where(eq(finWallet.id, old.id)).run();
    const fresh = add('cash', null);
    expect(runInTransaction((tx) => findWalletByKey(tx, 'cash'))).toEqual(fresh);
  });
});
