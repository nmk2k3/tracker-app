// The default wallet (AD-9): last used if active, else the oldest active wallet.
import { isWalletActive, resolveDefaultWallet, type Wallet } from './wallet';

const wallet = (id: string, createdAt: string, patch: Partial<Wallet> = {}) => ({
  id,
  createdAt,
  archivedAt: null as string | null,
  deletedAt: null as string | null,
  ...patch,
});

const cash = wallet('cash', '2026-12-01T00:00:00.000Z');
const bank = wallet('bank', '2026-12-02T00:00:00.000Z');
const momo = wallet('momo', '2026-12-03T00:00:00.000Z');

describe('isWalletActive', () => {
  it('is active unless archived or deleted', () => {
    expect(isWalletActive(cash)).toBe(true);
    expect(isWalletActive({ ...cash, archivedAt: 'x' })).toBe(false);
    expect(isWalletActive({ ...cash, deletedAt: 'x' })).toBe(false);
  });
});

describe('resolveDefaultWallet', () => {
  it('prefers the last-used wallet when it is active', () => {
    expect(resolveDefaultWallet([cash, bank, momo], 'bank')).toBe(bank);
  });

  it('falls back to the oldest active wallet when nothing was used yet', () => {
    expect(resolveDefaultWallet([momo, bank, cash], null)).toBe(cash);
  });

  it.each([
    ['archived', { archivedAt: '2026-12-04T00:00:00.000Z' }],
    ['deleted', { deletedAt: '2026-12-04T00:00:00.000Z' }],
  ])('falls back when the last-used wallet is %s', (_name, patch) => {
    expect(resolveDefaultWallet([{ ...bank, ...patch }, momo, { ...cash, archivedAt: 'x' }], 'bank')).toBe(momo);
  });

  it('falls back when the last-used id is unknown', () => {
    expect(resolveDefaultWallet([bank, cash], 'gone')).toBe(cash);
  });

  it('breaks a creation tie by id', () => {
    const a = wallet('a', cash.createdAt);
    const b = wallet('b', cash.createdAt);
    expect(resolveDefaultWallet([b, a], null)).toBe(a);
    expect(resolveDefaultWallet([a, b], null)).toBe(a);
  });

  it('is null when no wallet is active', () => {
    expect(resolveDefaultWallet([], null)).toBeNull();
    expect(resolveDefaultWallet([{ ...cash, archivedAt: 'x' }], 'cash')).toBeNull();
  });
});
