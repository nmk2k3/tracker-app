import ExpoModulesCore

// AD-20: keep the SQLite directory out of iCloud/iTunes backups. expo-sqlite has no such
// option, so the startup gate calls this before the database is first opened.
public class BackupExclusionModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BackupExclusion")

    AsyncFunction("excludeDirectoryFromBackup") { (path: String) in
      var url = Self.directoryUrl(path)
      try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try url.setResourceValues(values)
    }
  }

  // Accepts a plain path or a file:// URL string.
  private static func directoryUrl(_ path: String) -> URL {
    if path.hasPrefix("file://"), let url = URL(string: path) {
      return url
    }
    return URL(fileURLWithPath: path, isDirectory: true)
  }
}
