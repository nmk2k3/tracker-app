// Wallets (AD-3, AD-6, AD-17). Seeded wallets have a stable `key` and no `name`; their
// label comes from i18n `finance.wallet.<key>` unless the user renames them.

export const WALLET_TYPES = ['cash', 'bank', 'ewallet'] as const;
export type WalletType = (typeof WALLET_TYPES)[number];

/** The key of the wallet first launch creates. */
export const CASH_WALLET_KEY = 'cash';

export type Wallet = {
  id: string;
  key: string | null;
  name: string | null;
  type: WalletType;
  /** Minor units, ≥ 0. */
  openingBalance: number;
  /** Local `YYYY-MM-DD`, inclusive. */
  startDate: string;
  archivedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export function isWalletType(value: unknown): value is WalletType {
  return typeof value === 'string' && (WALLET_TYPES as readonly string[]).includes(value);
}

/** The i18n key of a wallet's label: its own name wins over a seeded key. */
export function walletLabelKey(wallet: Pick<Wallet, 'key' | 'name'>): string | null {
  return wallet.name === null && wallet.key !== null ? `finance.wallet.${wallet.key}` : null;
}

/** Neither archived nor deleted: can take new entries and be the default wallet. */
export function isWalletActive(wallet: Pick<Wallet, 'archivedAt' | 'deletedAt'>): boolean {
  return wallet.archivedAt === null && wallet.deletedAt === null;
}

/**
 * The entry sheet's (and transfer "From") wallet (AD-9): the last-used wallet if it is
 * still active, otherwise the oldest active wallet; null when no wallet is active.
 */
export function resolveDefaultWallet<T extends Pick<Wallet, 'id' | 'archivedAt' | 'deletedAt' | 'createdAt'>>(
  wallets: readonly T[],
  lastWalletId: string | null,
): T | null {
  const active = wallets.filter(isWalletActive);
  const last = lastWalletId === null ? undefined : active.find((wallet) => wallet.id === lastWalletId);
  if (last) return last;
  return (
    [...active].sort((a, b) =>
      a.createdAt === b.createdAt ? (a.id < b.id ? -1 : 1) : a.createdAt < b.createdAt ? -1 : 1,
    )[0] ?? null
  );
}
