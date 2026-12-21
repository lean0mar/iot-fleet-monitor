import { DEMO_TENANT, LOG_LEVELS } from '@fleet/contracts';
import { z } from 'zod';
import {
  DEFAULT_DUPLICATE_EVERY,
  DEFAULT_INVALID_EVERY,
  DEFAULT_LOG_LEVEL,
  DEFAULT_SCENARIO_CYCLE_SECONDS,
  DEFAULT_TELEMETRY_INTERVAL_MS,
  ENV_MESSAGES,
  FAULTS_DISABLED,
  MIN_SCENARIO_CYCLE_SECONDS,
  MIN_TELEMETRY_INTERVAL_MS,
} from '../constants/index.js';

const EnvSchema = z.object({
  MQTT_URL: z.url(),
  MQTT_TENANT: z.string().min(1).default(DEMO_TENANT),
  DEVICE_PASSWORD: z.string().min(1),
  TELEMETRY_INTERVAL_MS: z.coerce.number().int().min(MIN_TELEMETRY_INTERVAL_MS).default(DEFAULT_TELEMETRY_INTERVAL_MS),
  SCENARIO_CYCLE_SECONDS: z.coerce
    .number()
    .int()
    .min(MIN_SCENARIO_CYCLE_SECONDS)
    .default(DEFAULT_SCENARIO_CYCLE_SECONDS),
  DUPLICATE_EVERY: z.coerce.number().int().min(FAULTS_DISABLED).default(DEFAULT_DUPLICATE_EVERY),
  INVALID_EVERY: z.coerce.number().int().min(FAULTS_DISABLED).default(DEFAULT_INVALID_EVERY),
  LOG_LEVEL: z.enum(LOG_LEVELS).default(DEFAULT_LOG_LEVEL),
});

export type SimulatorEnv = z.infer<typeof EnvSchema>;

export const loadEnv = (source: NodeJS.ProcessEnv = process.env): SimulatorEnv => {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(ENV_MESSAGES.Invalid(z.prettifyError(parsed.error)));
  }
  return parsed.data;
};
