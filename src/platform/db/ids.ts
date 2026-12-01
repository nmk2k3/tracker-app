import { v7 } from 'uuid';

/** A new client-generated UUIDv7 primary key (AD-8). */
export function newId(): string {
  return v7();
}

/**
 * The current instant as UTC ISO-8601, for `created_at` / `updated_at` / `deleted_at` (AD-7).
 * Never use it to derive a calendar date: "today" comes only from core/domain/calendar.
 */
export function nowIso(now: Date = new Date()): string {
  return now.toISOString();
}
