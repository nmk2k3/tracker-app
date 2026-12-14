// The headline figures (AD-4, AD-6): derived from live rows every time, never stored. No
// balance column exists. Rows are plain shapes, so any read (Home, Wallets, Overview) can
// pass them in; tombstoned rows (`deletedAt` set) are ignored wherever they slip through.
import { monthKey } from '../../../core/domain/calendar';

/** An entry as the figures see it: `value` in minor units (> 0), direction from `kind`. */
export type FigureEntry = {
  kind: string | null;
  value: number | null;
  /** Local `YYYY-MM-DD`. */
  occurredOn: string;
  walletId: string;
  deletedAt?: string | null;
};

/** A wallet-to-wallet transfer (`fin_transfer`, Epic 3). Never an entry (AD-4). */
export type FigureTransfer = {
  fromWalletId: string;
  toWalletId: string;
  /** Minor units, > 0. */
  amount: number;
  occurredOn: string;
  deletedAt?: string | null;
};

export type FigureWallet = {
  id: string;
  /** Minor units, the balance at the start of `startDate`. */
  openingBalance: number;
  /** Local `YYYY-MM-DD`, inclusive. */
  startDate: string;
  deletedAt?: string | null;
};

const live = (row: { deletedAt?: string | null }) => row.deletedAt == null;

/** An entry's effect on its wallet: + income, − expense, 0 for anything else. */
function signed(entry: FigureEntry): number {
  const value = entry.value ?? 0;
  if (entry.kind === 'income') return value;
  if (entry.kind === 'expense') return -value;
  return 0;
}

/**
 * `opening_balance` + income − expense + transfers in − transfers out, counting only live
 * rows dated on or after `start_date`: earlier rows are already inside the opening
 * balance (they still count in spending figures).
 */
export function walletBalance(
  wallet: FigureWallet,
  entries: readonly FigureEntry[],
  transfers: readonly FigureTransfer[] = [],
): number {
  const counts = (row: { occurredOn: string; deletedAt?: string | null }) =>
    live(row) && row.occurredOn >= wallet.startDate;
  let balance = wallet.openingBalance;
  for (const entry of entries) if (entry.walletId === wallet.id && counts(entry)) balance += signed(entry);
  for (const transfer of transfers) {
    if (!counts(transfer)) continue;
    if (transfer.toWalletId === wallet.id) balance += transfer.amount;
    if (transfer.fromWalletId === wallet.id) balance -= transfer.amount;
  }
  return balance;
}

/** The sum of the balances of every non-deleted wallet, archived ones included (also the Wallets total). */
export function moneyLeft(
  wallets: readonly FigureWallet[],
  entries: readonly FigureEntry[],
  transfers: readonly FigureTransfer[] = [],
): number {
  return wallets.filter(live).reduce((sum, wallet) => sum + walletBalance(wallet, entries, transfers), 0);
}

const isLiveExpense = (entry: FigureEntry) => live(entry) && entry.kind === 'expense';

/** Live expenses dated in the month of `day` (usually `today()`), whatever any wallet's `start_date`. Transfers never count. */
export function spentInMonth(entries: readonly FigureEntry[], day: string): number {
  const month = monthKey(day);
  return entries
    .filter((entry) => isLiveExpense(entry) && monthKey(entry.occurredOn) === month)
    .reduce((sum, entry) => sum + (entry.value ?? 0), 0);
}

/** The day's live expenses only; income and transfers never count. */
export function dayTotal(entries: readonly FigureEntry[], day: string): number {
  return entries
    .filter((entry) => isLiveExpense(entry) && entry.occurredOn === day)
    .reduce((sum, entry) => sum + (entry.value ?? 0), 0);
}
