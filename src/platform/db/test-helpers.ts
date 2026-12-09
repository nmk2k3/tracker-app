/// <reference types="node" />
// Helpers for migration tests on real database files (TC-2). Test-only.
import Database from 'better-sqlite3';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { MIGRATIONS_FOLDER } from './node';

export function makeTempDir(): { dir: string; cleanup: () => void } {
  const dir = mkdtempSync(path.join(tmpdir(), 'trabit-db-'));
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

/**
 * Copies the real drizzle/ migrations into `dir` and appends `extra` migrations after
 * them, as drizzle-kit would (strictly increasing `when`). Returns the new folder.
 */
export function extendMigrations(dir: string, extra: { tag: string; sql: string }[]): string {
  const folder = path.join(dir, 'drizzle');
  cpSync(MIGRATIONS_FOLDER, folder, {
    recursive: true,
    filter: (src) => path.relative(MIGRATIONS_FOLDER, src).split(path.sep)[0] !== 'fixtures',
  });
  const journalPath = path.join(folder, 'meta', '_journal.json');
  const journal = JSON.parse(readFileSync(journalPath, 'utf8'));
  const last = journal.entries[journal.entries.length - 1];
  extra.forEach(({ tag, sql }, i) => {
    journal.entries.push({
      idx: last.idx + i + 1,
      version: last.version,
      when: last.when + (i + 1) * 1000,
      tag,
      breakpoints: true,
    });
    writeFileSync(path.join(folder, `${tag}.sql`), sql);
  });
  writeFileSync(journalPath, JSON.stringify(journal, null, 2));
  return folder;
}

/** Schema and every row of every table, for comparing two database files logically. */
export function dumpDatabase(file: string) {
  const db = new Database(file, { readonly: true, fileMustExist: true });
  try {
    const schema = db
      .prepare(`SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name`)
      .all() as { type: string; name: string; sql: string | null }[];
    const rows = Object.fromEntries(
      schema
        .filter((item) => item.type === 'table')
        .map((table) => [table.name, db.prepare(`SELECT * FROM "${table.name}" ORDER BY rowid`).all()]),
    );
    return { schema, rows };
  } finally {
    db.close();
  }
}
