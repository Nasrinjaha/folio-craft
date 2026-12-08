import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // Demo content for local development (also runs after `prisma migrate reset`).
    seed: 'tsx --env-file=.env prisma/seed.ts',
  },
  datasource: {
    // Fallback lets `prisma generate` (postinstall) run before .env exists.
    // Commands that touch the DB (migrate, studio) still need a real DATABASE_URL.
    url: process.env.DATABASE_URL ?? '',
  },
});
