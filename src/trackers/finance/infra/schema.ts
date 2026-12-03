// Finance tables (AD-3, AD-8, AD-17). Migrations are generated from this file by
// drizzle-kit (`npm run db:generate`); they are additive only and never hand-edited (AD-19).
import { sql } from 'drizzle-orm';
import { check, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { WALLET_TYPES } from '../domain/wallet';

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
    uniqueIndex('fin_wallet_key_live_unique').on(table.key).where(sql`${table.deletedAt} IS NULL`),
    check('fin_wallet_type_check', sql`${table.type} IN ${sql.raw(`(${WALLET_TYPES.map((type) => `'${type}'`).join(', ')})`)}`),
    check('fin_wallet_opening_balance_check', sql`${table.openingBalance} >= 0`),
  ],
);
