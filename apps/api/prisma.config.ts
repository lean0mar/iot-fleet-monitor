import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'src',
  migrations: { path: 'prisma/migrations', seed: 'node dist/prisma/seed.js' },
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
