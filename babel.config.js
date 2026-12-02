// Expo's default preset plus inline `.sql` imports, so drizzle/migrations.js can bundle
// the generated migration files (AD-19).
module.exports = function babelConfig(api) {
  api.cache(true);
  return {
    presets: [require.resolve('expo/internal/babel-preset')],
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
