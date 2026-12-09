// Finance tables (AD-3, AD-8, AD-17). Migrations are generated from this file by
// drizzle-kit (`npm run db:generate`); they are additive only and never hand-edited (AD-19).
import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

// Read-only: core's `entry` for the 1:1 foreign key (AD-3, AD-16). Never written here.
import { entry } from '../../../core/infra/schema';
import { CATEGORY_KINDS } from '../domain/category';
import { WALLET_TYPES } from '../domain/wallet';

/** `IN ('a', 'b')` for a CHECK over a closed list of literals. */
const oneOf = (values: readonly string[]) => sql.raw(`(${values.map((value) => `'${value}'`).join(', ')})`);

export const finWallet = sqliteTable(
  'fin_wallet',
  {
    // UUIDv7 text primary key (AD-8).
    id: text('id').primaryKey(),
    // Stable key of a seeded wallet (`cash`); null for user-created ones. Unique among
    // live wallets only (partial index below), as repositories ignore tombstones (AD-17).
    key: text('key'),
    // Null while a seeded wallet keeps its i18n label `finance.wallet.<key>`.
    name: text('name'),
    type: text('type', { enum: WALLET_TYPES }).notNull(),
    // Minor units, ≥ 0 in v1 (AD-5). No balance column exists (AD-6).
    openingBalance: integer('opening_balance').notNull().default(0),
    // Local `YYYY-MM-DD`, inclusive (AD-6, AD-7).
    startDate: text('start_date').notNull(),
    archivedAt: text('archived_at'),
    deletedAt: text('deleted_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('fin_wallet_key_live_unique')
      .on(table.key)
      .where(sql`${table.deletedAt} IS NULL`),
    check('fin_wallet_type_check', sql`${table.type} IN ${oneOf(WALLET_TYPES)}`),
    check('fin_wallet_opening_balance_check', sql`${table.openingBalance} >= 0`),
  ],
);

export const finCategory = sqliteTable(
  'fin_category',
  {
    id: text('id').primaryKey(),
    // Stable key of a seeded category (`food`, …, `other`); null for user-created ones.
    // Unique among live categories only (partial index below), as for wallets.
    key: text('key'),
    // Null while a seeded category keeps its i18n label `finance.category.<key>` (AD-10).
    label: text('label'),
    // Fixed at creation (AD-10); an entry's `kind` is always copied from here.
    kind: text('kind', { enum: CATEGORY_KINDS }).notNull(),
    // A Phosphor regular glyph name.
    icon: text('icon').notNull(),
    archivedAt: text('archived_at'),
    deletedAt: text('deleted_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('fin_category_key_live_unique')
      .on(table.key)
      .where(sql`${table.deletedAt} IS NULL`),
    check('fin_category_kind_check', sql`${table.kind} IN ${oneOf(CATEGORY_KINDS)}`),
  ],
);

// The finance extension of a core `entry`, keyed 1:1 by its id (AD-3). Never tombstoned
// itself: it lives and dies with its entry (AD-17).
export const finEntry = sqliteTable(
  'fin_entry',
  {
    entryId: text('entry_id')
      .primaryKey()
      .references(() => entry.id),
    walletId: text('wallet_id')
      .notNull()
      .references(() => finWallet.id),
    categoryId: text('category_id')
      .notNull()
      .references(() => finCategory.id),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('fin_entry_wallet_idx').on(table.walletId), index('fin_entry_category_idx').on(table.categoryId)],
);
