// drizzle-kit config (AD-19). `npm run db:generate` writes migrations to drizzle/ and
// `npm run check:migrations` (drizzle-kit check) validates the journal and snapshots.
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/**/infra/schema.ts',
  out: './drizzle',
});
