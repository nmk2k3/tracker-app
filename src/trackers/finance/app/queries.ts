// Finance query hooks (AD-9): the UI reads only through these, built on drizzle
// `useLiveQuery`, so they update when the tables they read change.
import { useMemo } from 'react';

import { getSetting } from '../../../core/app/setting-commands';
import { getDatabase } from '../../../platform/db';
import { useLiveQuery } from '../../../platform/db/live-query';
import { categoryLabelKey, orderCategories, type CategoryKind } from '../domain/category';
import { isWalletActive, resolveDefaultWallet, walletLabelKey } from '../domain/wallet';
import { anyEntryQuery, categoriesQuery, categoryUsageQuery, walletsQuery } from '../infra/read-queries';

/** A category chip: its label is the i18n key when `labelKey` is set, else `label`. */
export type CategoryOption = {
  id: string;
  key: string | null;
  kind: CategoryKind;
  icon: string;
  labelKey: string | null;
  label: string | null;
};

export type WalletOption = {
  id: string;
  labelKey: string | null;
  name: string | null;
  /** Local `YYYY-MM-DD`, inclusive: no entry can be dated earlier (AD-6). */
  startDate: string;
};

export type EntrySheetData = {
  /** False until every read has landed once. */
  loaded: boolean;
  /** Active categories in chip order (UX-DR13): expense, then income, by usage; `other` last. */
  categories: CategoryOption[];
  /** `resolveDefaultWallet`: the last-used wallet if active, else the oldest active one. */
  defaultWallet: WalletOption | null;
  /** The wallet selector shows only when more than one wallet is active (Epic 3). */
  activeWalletCount: number;
};

/** Everything the entry sheet shows besides the user's own input. */
export function useEntrySheetData(): EntrySheetData {
  const db = getDatabase();
  const categories = useLiveQuery(
    useMemo(() => categoriesQuery(db), [db]),
    [db],
  );
  const usage = useLiveQuery(
    useMemo(() => categoryUsageQuery(db), [db]),
    [db],
  );
  const wallets = useLiveQuery(
    useMemo(() => walletsQuery(db), [db]),
    [db],
  );

  const ordered = useMemo(() => {
    const uses: Record<string, number> = {};
    for (const row of usage.data) if (row.categoryId !== null) uses[row.categoryId] = row.uses;
    return orderCategories(categories.data, uses).map((category): CategoryOption => ({
      id: category.id,
      key: category.key,
      kind: category.kind,
      icon: category.icon,
      labelKey: categoryLabelKey(category),
      label: category.label,
    }));
  }, [categories.data, usage.data]);

  // `finance.lastWalletId` changes only inside `logEntry`, which also writes an entry, so
  // re-reading it whenever usage or wallets change keeps it current.
  const defaultWallet = useMemo(() => {
    const stored = getSetting('finance.lastWalletId');
    const wallet = resolveDefaultWallet(wallets.data, stored.ok ? stored.value : null);
    return wallet
      ? { id: wallet.id, labelKey: walletLabelKey(wallet), name: wallet.name, startDate: wallet.startDate }
      : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- usage.data marks a new entry
  }, [wallets.data, usage.data]);

  return {
    loaded: categories.loaded && usage.loaded && wallets.loaded,
    categories: ordered,
    defaultWallet,
    activeWalletCount: wallets.data.filter(isWalletActive).length,
  };
}

/** Whether any live finance entry exists; undefined only if the read has not landed (it failed). */
export function useHasEntries(): boolean | undefined {
  const db = getDatabase();
  const { data, loaded } = useLiveQuery(
    useMemo(() => anyEntryQuery(db), [db]),
    [db],
  );
  return loaded ? data.length > 0 : undefined;
}
