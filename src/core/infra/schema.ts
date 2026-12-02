// Core tables (AD-3, AD-8). Migrations are generated from this file by drizzle-kit
// (`npm run db:generate`); they are additive only and never hand-edited (AD-19).
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// UUIDv7 text primary key and UTC ISO-8601 timestamps on every row (AD-8).
const id = () => text('id').primaryKey();
const timestamps = {
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
};

export const tracker = sqliteTable('tracker', {
  id: id(),
  primitive: text('primitive').notNull(),
  name: text('name').notNull(),
  // JSON-encoded per-primitive settings.
  settings: text('settings').notNull().default('{}'),
  privacy: text('privacy', { enum: ['private', 'shareable'] }).notNull(),
  privacyLocked: integer('privacy_locked', { mode: 'boolean' }).notNull().default(false),
  // Null for a data-only tracker; unique for a module's single-instance tracker (AD-18).
  moduleKey: text('module_key').unique(),
  ...timestamps,
});

export const entry = sqliteTable(
  'entry',
  {
    id: id(),
    trackerId: text('tracker_id')
      .notNull()
      .references(() => tracker.id),
    // Local calendar date `YYYY-MM-DD` (AD-7).
    occurredOn: text('occurred_on').notNull(),
    // Meaning depends on the tracker's primitive; null for nested structured logs (AD-3).
    value: integer('value'),
    kind: text('kind'),
    subjectKey: text('subject_key'),
    note: text('note'),
    deletedAt: text('deleted_at'),
    ...timestamps,
  },
  (table) => [index('entry_tracker_occurred_on_idx').on(table.trackerId, table.occurredOn)],
);

export const setting = sqliteTable('setting', {
  id: id(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  ...timestamps,
});
