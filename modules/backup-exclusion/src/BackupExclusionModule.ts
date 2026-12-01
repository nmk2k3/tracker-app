import { requireOptionalNativeModule } from 'expo';

interface BackupExclusionNativeModule {
  excludeDirectoryFromBackup(path: string): Promise<void>;
}

// Native only on iOS; null on Android, where `android.allowBackup: false` covers AD-20.
export default requireOptionalNativeModule<BackupExclusionNativeModule>('BackupExclusion');
