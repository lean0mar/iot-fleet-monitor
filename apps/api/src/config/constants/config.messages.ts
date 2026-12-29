export const CONFIG_MESSAGES = {
  INVALID_ENV: (details: string): string => `Invalid environment:\n${details}`,
  INVALID_WEBHOOK_URL: 'Must be empty or an http(s) address',
} as const;
