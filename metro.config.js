// Expo's default Metro config, plus `.sql` as a source extension for drizzle migrations (AD-19).
// drizzle/migrations.js inlines each `.sql` file, and Metro caches the transformed
// migrations.js by its own contents only: after regenerating a migration under the same
// name, run `npx expo start --clear` so the new SQL is bundled.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.sourceExts.push('sql');

module.exports = config;
