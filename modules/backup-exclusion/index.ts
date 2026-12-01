// AD-20: exclude a directory (the SQLite directory) from OS backup.
import { Platform } from 'react-native';

import BackupExclusionModule from './src/BackupExclusionModule';

/**
 * Marks `path` as excluded from iCloud/iTunes backup, creating the directory if missing.
 * A no-op off iOS. On iOS a missing native module is an error, so the database is never
 * opened without the exclusion in place.
 */
export async function excludeDirectoryFromBackup(path: string): Promise<void> {
  if (Platform.OS !== 'ios') return;
  if (!BackupExclusionModule) {
    throw new Error('BackupExclusion native module is missing; rebuild the iOS app.');
  }
  await BackupExclusionModule.excludeDirectoryFromBackup(path);
}
