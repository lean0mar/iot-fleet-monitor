export const CONFIG_MESSAGES = {
  INVALID_ENV: (details: string): string => `Invalid environment:\n${details}`,
} as const;
