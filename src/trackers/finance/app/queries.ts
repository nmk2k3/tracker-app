// Finance query hooks (AD-9): the UI reads only through these, built on drizzle
// `useLiveQuery`, so they update when the tables they read change.
import { useMemo, useSyncExternalStore } from 'react';

import { getSetting } from '../../../core/app/setting-commands';
import { onDayChange, today } from '../../../core/domain/calendar';
import { getDatabase } from '../../../platform/db';
import { useLiveQuery } from '../../../platform/db/live-query';
import { categoryLabelKey, isCategoryKind, orderCategories, type CategoryKind } from '../domain/category';
import { groupByDay, recentDays, type FeedDay, type FeedEntry, type FeedTransfer } from '../domain/feed';
import { moneyLeft, spentInMonth } from '../domain/figures';
import { isWalletActive, resolveDefaultWallet, walletLabelKey } from '../domain/wallet';
import {
  anyEntryQuery,
  categoriesQuery,
  categoryUsageQuery,
  homeEntriesQuery,
  walletsQuery,
} from '../infra/read-queries';

// The feed contract (AD-21): every list of entries and transfers uses these.
export {
  groupByDay,
  recentDays,
  weekStrip,
  withGaps,
  type FeedDay,
  type FeedEntry,
  type FeedGap,
  type FeedRow,
  type FeedSlot,
  type FeedTransfer,
  type WeekDay,
} from '../domain/feed';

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
    return wallet ? { id: wallet.id, labelKey: walletLabelKey(wallet), name: wallet.name } : null;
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

/** Today's local date, re-rendering when the calendar's day changes (AD-7). */
export function useToday(): string {
  return useSyncExternalStore(onDayChange, today);
}

/** How many logged days Home's feed shows (AD-21): bounded by days, never by rows. */
export const HOME_FEED_DAYS = 7;

/** A label from i18n when `labelKey` is set, else the user's own `label`. */
export type FeedLabel = { labelKey: string | null; label: string | null };

export type HomeFeedEntry = FeedEntry & { icon: string; category: FeedLabel; wallet: FeedLabel };
export type HomeFeedTransfer = FeedTransfer & { from: FeedLabel; to: FeedLabel };
/** A `FeedRow` with what a row shows: the category's icon and label, the wallet names. */
export type HomeFeedRow = HomeFeedEntry | HomeFeedTransfer;

export type HomeData = {
  /** False until every read has landed once. */
  loaded: boolean;
  /** Minor units: the sum of every non-deleted wallet's balance (AD-6). */
  moneyLeft: number;
  /** Minor units: this local month's expenses (AD-6). */
  spentThisMonth: number;
  /** The last 7 logged days, newest first, with their totals. */
  days: FeedDay<HomeFeedRow>[];
  hasEntries: boolean;
  /** Today's local date, for relative day labels; moves on with `onDayChange`. */
  today: string;
};

/**
 * Home's transfers: none until `fin_transfer` exists. Epic 3 replaces this with a live read;
 * the feed, `moneyLeft` and `hasEntries` all take it from here.
 */
const NO_TRANSFERS: FeedTransfer[] = [];

const UNKNOWN_CATEGORY: { icon: string; category: FeedLabel } = {
  icon: 'dots-three',
  category: { labelKey: 'finance.category.other', label: null },
};

/**
 * Everything Home shows (AD-14): one hook, three live reads on the query builder (entries,
 * wallets, categories), so any save, edit or delete re-renders it, and `today()` followed
 * through `onDayChange` so "this month" moves on at midnight. Transfers arrive with
 * `fin_transfer` in Epic 3; until then none are passed.
 */
export function useHomeData(): HomeData {
  const db = getDatabase();
  const entries = useLiveQuery(
    useMemo(() => homeEntriesQuery(db), [db]),
    [db],
  );
  const wallets = useLiveQuery(
    useMemo(() => walletsQuery(db), [db]),
    [db],
  );
  const categories = useLiveQuery(
    useMemo(() => categoriesQuery(db), [db]),
    [db],
  );
  const day = useToday();

  const rows = useMemo(
    () =>
      entries.data.flatMap((row): FeedEntry[] =>
        isCategoryKind(row.kind) && row.value !== null
          ? [
              {
                type: 'entry',
                id: row.id,
                occurredOn: row.occurredOn,
                createdAt: row.createdAt,
                kind: row.kind,
                value: row.value,
                note: row.note,
                walletId: row.walletId,
                categoryId: row.categoryId,
              },
            ]
          : [],
      ),
    [entries.data],
  );

  const days = useMemo(() => {
    const walletLabels = new Map(
      wallets.data.map((wallet) => [wallet.id, { labelKey: walletLabelKey(wallet), label: wallet.name }]),
    );
    const categoryLabels = new Map(
      categories.data.map((category) => [
        category.id,
        { icon: category.icon, category: { labelKey: categoryLabelKey(category), label: category.label } },
      ]),
    );
    const walletLabel = (id: string): FeedLabel => walletLabels.get(id) ?? { labelKey: null, label: null };
    const labelled = [
      ...rows.map((row): HomeFeedRow => ({
        ...row,
        ...(categoryLabels.get(row.categoryId) ?? UNKNOWN_CATEGORY),
        wallet: walletLabel(row.walletId),
      })),
      ...NO_TRANSFERS.map((row): HomeFeedRow => ({
        ...row,
        from: walletLabel(row.fromWalletId),
        to: walletLabel(row.toWalletId),
      })),
    ];
    return groupByDay(recentDays(labelled, HOME_FEED_DAYS));
  }, [rows, wallets.data, categories.data]);

  return {
    loaded: entries.loaded && wallets.loaded && categories.loaded,
    moneyLeft: useMemo(() => moneyLeft(wallets.data, rows, NO_TRANSFERS), [wallets.data, rows]),
    spentThisMonth: useMemo(() => spentInMonth(rows, day), [rows, day]),
    days,
    hasEntries: rows.length > 0 || NO_TRANSFERS.length > 0,
    today: day,
  };
}
