import { pino } from 'pino';
import { cyclePhase, DEMO_FLEET, isPoweredOff } from '@fleet/contracts';
import { loadEnv } from './config/env.js';
import { DEVICE_SEED_STEP, FLEET_LOG_MESSAGES, SCENARIO_TICK_MS } from './constants/index.js';
import { VirtualDevice } from './device/virtual-device.js';

const env = loadEnv();
const logger = pino({ level: env.LOG_LEVEL });
const startedAt = Date.now();

const devices = DEMO_FLEET.map(
  (device, index) =>
    new VirtualDevice({
      device,
      seed: index * DEVICE_SEED_STEP,
      tenant: env.MQTT_TENANT,
      mqttUrl: env.MQTT_URL,
      password: env.DEVICE_PASSWORD,
      intervalMs: env.TELEMETRY_INTERVAL_MS,
      cycleSeconds: env.SCENARIO_CYCLE_SECONDS,
      duplicateEvery: env.DUPLICATE_EVERY,
      invalidEvery: env.INVALID_EVERY,
      startedAt,
      logger,
    }),
);

const applyScenario = (): void => {
  const phase = cyclePhase(Date.now() - startedAt, env.SCENARIO_CYCLE_SECONDS);
  for (const device of devices) {
    const shouldBeOff = isPoweredOff(device.id, phase);
    if (shouldBeOff && device.connected) device.cutPower();
    if (!shouldBeOff && !device.connected) device.powerOn();
  }
};

applyScenario();
const scenarioTimer = setInterval(applyScenario, SCENARIO_TICK_MS);
logger.info(
  { devices: devices.length, url: env.MQTT_URL, cycleSeconds: env.SCENARIO_CYCLE_SECONDS },
  FLEET_LOG_MESSAGES.Started,
);

const stop = async (): Promise<void> => {
  clearInterval(scenarioTimer);
  await Promise.allSettled(devices.map((device) => device.shutdown()));
  logger.info(FLEET_LOG_MESSAGES.Stopped);
  process.exit(0);
};

process.once('SIGINT', () => void stop());
process.once('SIGTERM', () => void stop());
