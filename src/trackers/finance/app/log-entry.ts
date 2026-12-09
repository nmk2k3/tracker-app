// Logging an expense or income (CAP-1; AD-3, AD-5, AD-9, AD-10, AD-16). One command, one
// transaction: the core `entry`, its `fin_entry` and `finance.lastWalletId` are written
// together or not at all.
import { insertTrackerEntry } from '../../../core/app/entry-operations';
import { findModuleTracker } from '../../../core/app/module-tracker';
import { upsertSettings } from '../../../core/app/setting-commands';
import { today } from '../../../core/domain/calendar';
import { fail, ok, type Result } from '../../../core/domain/result';
import { runInTransaction } from '../../../platform/db';
import { otherCategoryKey, type CategoryKind } from '../domain/category';
import { normalizeNote, validateNewEntry } from '../domain/entry';
import { FINANCE_ERRORS } from '../domain/error-codes';
import { FINANCE_MODULE_KEY } from '../domain/module';
import { findCategoryById, findCategoryByKey } from '../infra/category-repository';
import { insertFinEntry } from '../infra/entry-repository';
import { findWalletById } from '../infra/wallet-repository';

export type LogEntryInput = {
  /** Minor units from `parseMoney`, > 0. */
  amount: number;
  walletId: string;
  /** Missing (undefined or null) files the entry under the fallback of `kind` (AD-10). */
  categoryId?: string | null;
  /** Picks the fallback when `categoryId` is missing; ignored otherwise. Defaults to expense. */
  kind?: CategoryKind;
  /** Local `YYYY-MM-DD`; defaults to today. */
  occurredOn?: string;
  /** Trimmed; blank means none. At most `NOTE_MAX_CHARS` characters. */
  note?: string | null;
};

export type LoggedEntry = {
  id: string;
  amount: number;
  kind: CategoryKind;
  occurredOn: string;
  walletId: string;
  categoryId: string;
  note: string | null;
};

/**
 * Validates (amount, note, date, wallet, category, in that order) and writes the entry.
 * `kind` always comes from the stored category. Expected failures return their code; an
 * unexpected database error rolls everything back and returns `finance.saveFailed`, so the
 * sheet can keep the input and offer a retry. Never throws.
 */
export function logEntry(input: LogEntryInput): Result<LoggedEntry> {
  // Read once, so the default date and the future-date check agree.
  const day = today();
  const occurredOn = input.occurredOn ?? day;
  const note = normalizeNote(input.note) as string | null;

  try {
    return runInTransaction((tx) => {
      const wallet = findWalletById(tx, input.walletId);
      const category =
        input.categoryId === undefined || input.categoryId === null
          ? findCategoryByKey(tx, otherCategoryKey(input.kind ?? 'expense'))
          : findCategoryById(tx, input.categoryId);
      const invalid = validateNewEntry({ amount: input.amount, occurredOn, note }, { today: day, wallet, category });
      if (invalid) return fail<LoggedEntry>(invalid);
      // Both checked by validateNewEntry; narrowed here for the compiler.
      if (!wallet || !category) return fail<LoggedEntry>(FINANCE_ERRORS.saveFailed);

      const tracker = findModuleTracker(tx, FINANCE_MODULE_KEY);
      // Seeding runs before any route renders, so this is a broken install, not user input.
      if (!tracker) throw new Error('logEntry: the finance tracker is not seeded');

      const row = insertTrackerEntry(tx, {
        trackerId: tracker.id,
        occurredOn,
        value: input.amount,
        kind: category.kind,
        subjectKey: category.id,
        note,
      });
      insertFinEntry(tx, { entryId: row.id, walletId: wallet.id, categoryId: category.id });
      upsertSettings(tx, { 'finance.lastWalletId': wallet.id });
      return ok<LoggedEntry>({
        id: row.id,
        amount: input.amount,
        kind: category.kind,
        occurredOn,
        walletId: wallet.id,
        categoryId: category.id,
        note,
      });
    });
  } catch (error) {
    if (__DEV__) console.error('logEntry failed', error);
    return fail(FINANCE_ERRORS.saveFailed);
  }
}
