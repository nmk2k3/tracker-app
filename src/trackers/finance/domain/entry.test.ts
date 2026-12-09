// New-entry validation (AD-5, AD-6, AD-7, AD-10): every rule and the order they apply in.
import { FINANCE_ERRORS } from './error-codes';
import { NOTE_MAX_CHARS, normalizeNote, validateNewEntry, type NewEntryContext, type NewEntryInput } from './entry';
import { isValidAmount, MAX_AMOUNT_MINOR } from './money';

const TODAY = '2026-12-06';
const input: NewEntryInput = { amount: 25000, occurredOn: TODAY, note: null };
const context: NewEntryContext = {
  today: TODAY,
  wallet: { archivedAt: null, deletedAt: null, startDate: '2026-12-01' },
  category: { archivedAt: null, deletedAt: null },
};

describe('isValidAmount', () => {
  it.each([
    [1, true],
    [25000, true],
    [MAX_AMOUNT_MINOR, true],
    [0, false],
    [-1, false],
    [MAX_AMOUNT_MINOR + 1, false],
    [1.5, false],
    [Number.NaN, false],
    [Number.POSITIVE_INFINITY, false],
    ['25000', false],
    [null, false],
  ])('%p → %p', (value, expected) => {
    expect(isValidAmount(value)).toBe(expected);
  });
});

describe('normalizeNote', () => {
  it.each([
    [undefined, null],
    [null, null],
    ['', null],
    ['   ', null],
    ['  phở  ', 'phở'],
    [42, 42],
  ])('%p → %p', (note, expected) => {
    expect(normalizeNote(note)).toBe(expected);
  });
});

describe('validateNewEntry', () => {
  it('accepts a valid entry, on the wallet start date too, with a 100-character note', () => {
    expect(validateNewEntry(input, context)).toBeNull();
    expect(validateNewEntry({ ...input, occurredOn: '2026-12-01' }, context)).toBeNull();
    expect(validateNewEntry({ ...input, note: 'a'.repeat(NOTE_MAX_CHARS) }, context)).toBeNull();
    // Characters, not UTF-16 units: 100 emoji fit.
    expect(validateNewEntry({ ...input, note: '🍜'.repeat(NOTE_MAX_CHARS) }, context)).toBeNull();
  });

  it('NOTE_MAX_CHARS is 100', () => {
    expect(NOTE_MAX_CHARS).toBe(100);
  });

  it.each<[string, Partial<NewEntryInput>, Partial<NewEntryContext>, string]>([
    ['zero amount', { amount: 0 }, {}, FINANCE_ERRORS.amountInvalid],
    ['negative amount', { amount: -5 }, {}, FINANCE_ERRORS.amountInvalid],
    ['over the limit', { amount: MAX_AMOUNT_MINOR + 1 }, {}, FINANCE_ERRORS.amountInvalid],
    ['fractional amount', { amount: 12.5 }, {}, FINANCE_ERRORS.amountInvalid],
    ['101-character note', { note: 'a'.repeat(101) }, {}, FINANCE_ERRORS.noteTooLong],
    ['non-string note', { note: 5 as unknown as string }, {}, FINANCE_ERRORS.noteTooLong],
    ['malformed date', { occurredOn: '06/12/2026' }, {}, FINANCE_ERRORS.dateInvalid],
    ['impossible date', { occurredOn: '2026-02-30' }, {}, FINANCE_ERRORS.dateInvalid],
    ['tomorrow', { occurredOn: '2026-12-07' }, {}, FINANCE_ERRORS.dateInFuture],
    ['no wallet', {}, { wallet: null }, FINANCE_ERRORS.walletNotFound],
    ['deleted wallet', {}, { wallet: { ...context.wallet!, deletedAt: 'x' } }, FINANCE_ERRORS.walletNotFound],
    ['archived wallet', {}, { wallet: { ...context.wallet!, archivedAt: 'x' } }, FINANCE_ERRORS.walletArchived],
    ['before the wallet start', { occurredOn: '2026-11-30' }, {}, FINANCE_ERRORS.walletBeforeStart],
    ['no category', {}, { category: null }, FINANCE_ERRORS.categoryNotFound],
    ['deleted category', {}, { category: { archivedAt: null, deletedAt: 'x' } }, FINANCE_ERRORS.categoryNotFound],
    ['archived category', {}, { category: { archivedAt: 'x', deletedAt: null } }, FINANCE_ERRORS.categoryNotFound],
  ])('rejects %s', (_name, patch, contextPatch, code) => {
    expect(validateNewEntry({ ...input, ...patch }, { ...context, ...contextPatch })).toBe(code);
  });

  it('checks in order: amount, note, date format, future, wallet, category', () => {
    const everythingWrong: NewEntryContext = { today: TODAY, wallet: null, category: null };
    expect(validateNewEntry({ amount: 0, note: 'a'.repeat(101), occurredOn: 'x' }, everythingWrong)).toBe(
      FINANCE_ERRORS.amountInvalid,
    );
    expect(validateNewEntry({ amount: 1, note: 'a'.repeat(101), occurredOn: 'x' }, everythingWrong)).toBe(
      FINANCE_ERRORS.noteTooLong,
    );
    expect(validateNewEntry({ amount: 1, note: null, occurredOn: 'x' }, everythingWrong)).toBe(
      FINANCE_ERRORS.dateInvalid,
    );
    expect(validateNewEntry({ amount: 1, note: null, occurredOn: '2027-01-01' }, everythingWrong)).toBe(
      FINANCE_ERRORS.dateInFuture,
    );
    expect(validateNewEntry({ amount: 1, note: null, occurredOn: TODAY }, everythingWrong)).toBe(
      FINANCE_ERRORS.walletNotFound,
    );
    expect(
      validateNewEntry(
        { amount: 1, note: null, occurredOn: '2026-11-01' },
        { ...everythingWrong, wallet: { ...context.wallet!, archivedAt: 'x' } },
      ),
    ).toBe(FINANCE_ERRORS.walletArchived);
    expect(
      validateNewEntry(
        { amount: 1, note: null, occurredOn: '2026-11-01' },
        { ...everythingWrong, wallet: context.wallet },
      ),
    ).toBe(FINANCE_ERRORS.walletBeforeStart);
    expect(validateNewEntry(input, { ...everythingWrong, wallet: context.wallet })).toBe(
      FINANCE_ERRORS.categoryNotFound,
    );
  });
});
