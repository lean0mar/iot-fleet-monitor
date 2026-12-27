export const SEED_LOGGER_CONTEXT = 'Seed';

export const SEED_MESSAGES = {
  MISSING_DATABASE_URL: 'DATABASE_URL is required to seed',
  SEEDED: (devices: number): string => `Seeded ${devices} devices`,
} as const;
