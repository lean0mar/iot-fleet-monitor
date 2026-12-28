import { LOG_LEVELS } from '@fleet/contracts';
import { z } from 'zod';
import { CONFIG_MESSAGES } from './constants/index.js';

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive(),
  LOG_LEVEL: z.enum(LOG_LEVELS),
  CORS_ORIGIN: z
    .string()
    .optional()
    .transform((value) => (value ? value.split(',') : [])),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  MQTT_URL: z.string().min(1),
  MQTT_USERNAME: z.string().min(1),
  MQTT_PASSWORD: z.string().min(1),
  MQTT_CLIENT_ID_PREFIX: z.string().min(1),
  DEMO_USERNAME: z.string().min(1),
  DEMO_PASSWORD: z.string().min(1),
  SESSION_COOKIE_SECURE: z.stringbool(),
  ALERT_WEBHOOK_URL: z
    .union([z.literal(''), z.url({ protocol: /^https?$/ })], CONFIG_MESSAGES.INVALID_WEBHOOK_URL)
    .optional()
    .transform((value) => value || undefined),
});

export type Env = z.infer<typeof EnvSchema>;

export const validateEnv = (config: Record<string, unknown>): Env => {
  const parsed = EnvSchema.safeParse(config);
  if (!parsed.success) {
    throw new Error(CONFIG_MESSAGES.INVALID_ENV(z.prettifyError(parsed.error)));
  }
  return parsed.data;
};
