import { Platform } from 'react-native';

import { excludeDirectoryFromBackup } from './index';

const mockNative = { excludeDirectoryFromBackup: jest.fn(async () => {}) };
let mockModule: typeof mockNative | null = mockNative;
jest.mock('./src/BackupExclusionModule', () => ({
  __esModule: true,
  get default() {
    return mockModule;
  },
}));

const setOS = (os: typeof Platform.OS) => Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

describe('excludeDirectoryFromBackup', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    setOS(originalOS);
    mockModule = mockNative;
    jest.clearAllMocks();
  });

  it('calls the native module on iOS', async () => {
    setOS('ios');
    await excludeDirectoryFromBackup('/Documents/SQLite');
    expect(mockNative.excludeDirectoryFromBackup).toHaveBeenCalledWith('/Documents/SQLite');
  });

  it('fails on iOS when the native module is missing, so the database is not opened unprotected', async () => {
    setOS('ios');
    mockModule = null;
    await expect(excludeDirectoryFromBackup('/Documents/SQLite')).rejects.toThrow('BackupExclusion');
  });

  it('is a no-op on Android', async () => {
    setOS('android');
    mockModule = null;
    await expect(excludeDirectoryFromBackup('/data/databases')).resolves.toBeUndefined();
    expect(mockNative.excludeDirectoryFromBackup).not.toHaveBeenCalled();
  });
});
