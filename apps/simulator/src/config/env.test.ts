import { DEMO_TENANT } from '@fleet/contracts';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO_CYCLE_SECONDS, DEFAULT_TELEMETRY_INTERVAL_MS } from '../constants/index.js';
import { loadEnv } from './env.js';

const MQTT_URL = 'mqtt://localhost:1883';

describe('loadEnv', () => {
  it('applies the demo defaults when only the broker URL and the device password are given', () => {
    expect(loadEnv({ MQTT_URL, DEVICE_PASSWORD: 'secret' })).toMatchObject({
      MQTT_URL,
      MQTT_TENANT: DEMO_TENANT,
      TELEMETRY_INTERVAL_MS: DEFAULT_TELEMETRY_INTERVAL_MS,
      SCENARIO_CYCLE_SECONDS: DEFAULT_SCENARIO_CYCLE_SECONDS,
    });
  });

  it('coerces numbers that arrive as strings from the environment', () => {
    expect(loadEnv({ MQTT_URL, DEVICE_PASSWORD: 'secret', TELEMETRY_INTERVAL_MS: '5000' }).TELEMETRY_INTERVAL_MS).toBe(
      5_000,
    );
  });

  it('requires the broker URL', () => {
    expect(() => loadEnv({ DEVICE_PASSWORD: 'secret' })).toThrow(/MQTT_URL/);
  });

  it('fails fast and names every invalid variable', () => {
    expect(() => loadEnv({ MQTT_URL, TELEMETRY_INTERVAL_MS: '10' })).toThrow(
      /DEVICE_PASSWORD[\s\S]*TELEMETRY_INTERVAL_MS|TELEMETRY_INTERVAL_MS[\s\S]*DEVICE_PASSWORD/,
    );
  });
});
