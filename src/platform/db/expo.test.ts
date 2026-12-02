/// <reference types="node" />
// Device startup wiring (AD-16, AD-19, AD-20; TEA P0-017), with the native pieces mocked.
import { readFileSync } from 'node:fs';
import path from 'node:path';

import appConfig from '../../../app.json';
import migrations from '../../../drizzle/migrations';
import { BACKUP_NAME, DATABASE_NAME, createExpoStartupAdapter, startAppDatabase } from './expo';

const calls: string[] = [];

const mockClient = (name: string) => ({
  name,
  execSync: jest.fn(),
  closeSync: jest.fn(() => calls.push(`close ${name}`)),
});

jest.mock('expo-sqlite', () => ({
  defaultDatabaseDirectory: '/Documents/SQLite',
  openDatabaseSync: jest.fn((name: string) => {
    calls.push(`open ${name}`);
    return mockClient(name);
  }),
  backupDatabaseSync: jest.fn(({ sourceDatabase, destDatabase }) =>
    calls.push(`backup ${sourceDatabase.name} -> ${destDatabase.name}`),
  ),
}));

jest.mock('../../../modules/backup-exclusion', () => ({
  excludeDirectoryFromBackup: jest.fn(async (dir: string) => {
    calls.push(`exclude ${dir}`);
  }),
}));

let mockStatus: 'fresh' | 'pending' | 'current' = 'fresh';
jest.mock('./migration-status', () => ({ readMigrationStatus: () => mockStatus }));

jest.mock('drizzle-orm/expo-sqlite', () => ({
  drizzle: (client: unknown) => ({ $client: client }),
}));

jest.mock('drizzle-orm/expo-sqlite/migrator', () => ({
  migrate: jest.fn(async () => {
    calls.push('migrate');
  }),
}));

const sqlite = jest.requireMock('expo-sqlite');
const { migrate } = jest.requireMock('drizzle-orm/expo-sqlite/migrator');

beforeEach(() => {
  calls.length = 0;
  jest.clearAllMocks();
});

describe('device startup', () => {
  it('disables Android backup in the app config (AD-20)', () => {
    expect(appConfig.expo.android.allowBackup).toBe(false);
  });

  it('excludes the SQLite directory from backup before opening trabit.db with the change listener', async () => {
    mockStatus = 'fresh';
    await startAppDatabase();
    expect(calls).toEqual(['exclude /Documents/SQLite', `open ${DATABASE_NAME}`, 'migrate']);
    expect(sqlite.openDatabaseSync).toHaveBeenCalledWith('trabit.db', { enableChangeListener: true });
    expect(sqlite.openDatabaseSync.mock.results[0].value.execSync).toHaveBeenCalledWith('PRAGMA foreign_keys = ON');
  });

  it('backs up to trabit.db.bak before running a pending migration with the bundled migrations', async () => {
    mockStatus = 'pending';
    await startAppDatabase();
    expect(calls).toEqual([
      'exclude /Documents/SQLite',
      'open trabit.db',
      'open trabit.db.bak',
      'backup trabit.db -> trabit.db.bak',
      'close trabit.db.bak',
      'migrate',
    ]);
    expect(BACKUP_NAME).toBe('trabit.db.bak');
    expect(migrate).toHaveBeenCalledWith(expect.anything(), migrations);
  });

  it('neither backs up nor migrates when up to date', async () => {
    mockStatus = 'current';
    await startAppDatabase();
    expect(calls).toEqual(['exclude /Documents/SQLite', 'open trabit.db']);
  });

  it('closes trabit.db when the migration fails', async () => {
    mockStatus = 'pending';
    migrate.mockRejectedValueOnce(new Error('broken migration'));
    await expect(startAppDatabase()).rejects.toThrow('broken migration');
    expect(calls.at(-1)).toBe('close trabit.db');
  });

  it('bundles every journal entry with its .sql inlined', () => {
    const adapter = createExpoStartupAdapter();
    expect(adapter.journal.entries.length).toBeGreaterThan(0);
    for (const entry of adapter.journal.entries) {
      const key = `m${String(entry.idx).padStart(4, '0')}`;
      const file = path.join(__dirname, '../../../drizzle', `${entry.tag}.sql`);
      expect(migrations.migrations[key]).toBe(readFileSync(file, 'utf8'));
    }
  });
});
