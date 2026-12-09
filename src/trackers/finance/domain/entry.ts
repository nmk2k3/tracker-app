// New-entry rules (AD-5, AD-6, AD-7, AD-10). Pure: today, the wallet and the category are
// looked up by the command and passed in.
import { isLocalDate } from '../../../core/domain/calendar';
import { isCategoryActive, type Category } from './category';
import { FINANCE_ERRORS } from './error-codes';
import { isValidAmount } from './money';
import type { Wallet } from './wallet';

/** The longest note, in characters (AD-5). */
export const NOTE_MAX_CHARS = 100;

export type NewEntryInput = {
  /** Minor units, > 0. */
  amount: number;
  /** Local `YYYY-MM-DD`. */
  occurredOn: string;
  note: string | null;
};

export type NewEntryContext = {
  today: string;
  /** The live wallet with the requested id, or null when there is none. */
  wallet: Pick<Wallet, 'archivedAt' | 'deletedAt' | 'startDate'> | null;
  /** The live category with the requested id (or `other`), or null when there is none. */
  category: Pick<Category, 'archivedAt' | 'deletedAt'> | null;
};

/** A trimmed note, null when blank. Non-strings pass through for `validateNewEntry` to reject. */
export function normalizeNote(note: unknown): unknown {
  if (note === undefined || note === null) return null;
  if (typeof note !== 'string') return note;
  const trimmed = note.trim();
  return trimmed === '' ? null : trimmed;
}

/** Counts characters (code points), so an emoji or a composed letter counts once. */
function noteLength(note: string): number {
  return [...note.normalize('NFC')].length;
}

/**
 * The first error code for a new entry, or null when it is valid. Checked in this order:
 * amount, note, date format, future date, wallet (found, active, start date), category
 * (found, live, not archived).
 */
export function validateNewEntry(input: NewEntryInput, context: NewEntryContext): string | null {
  if (!isValidAmount(input.amount)) return FINANCE_ERRORS.amountInvalid;
  if (input.note !== null && (typeof input.note !== 'string' || noteLength(input.note) > NOTE_MAX_CHARS)) {
    return FINANCE_ERRORS.noteTooLong;
  }
  if (!isLocalDate(input.occurredOn)) return FINANCE_ERRORS.dateInvalid;
  // `YYYY-MM-DD` strings order as dates.
  if (input.occurredOn > context.today) return FINANCE_ERRORS.dateInFuture;
  const { wallet, category } = context;
  if (wallet === null || wallet.deletedAt !== null) return FINANCE_ERRORS.walletNotFound;
  if (wallet.archivedAt !== null) return FINANCE_ERRORS.walletArchived;
  if (input.occurredOn < wallet.startDate) return FINANCE_ERRORS.walletBeforeStart;
  if (category === null || !isCategoryActive(category)) return FINANCE_ERRORS.categoryNotFound;
  return null;
}
