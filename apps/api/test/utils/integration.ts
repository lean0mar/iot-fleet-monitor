import { randomUUID } from 'node:crypto';
import mqtt, { type MqttClient } from 'mqtt';
import { DEMO_TENANT, DEVICE_TOPICS } from '@fleet/contracts';

const MQTT_URL = process.env.MQTT_URL ?? 'mqtt://localhost:1883';
const DEVICE_PASSWORD = process.env.DEVICE_PASSWORD ?? '';

export const waitFor = async <T>(
  probe: () => Promise<T | null | undefined | false>,
  timeoutMs = 15_000,
): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const result = await probe();
    if (result) return result;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Condition not met within ${timeoutMs} ms`);
};

export const connectDevice = (deviceId: string, withWill = false): Promise<MqttClient> =>
  new Promise((resolve, reject) => {
    const client = mqtt.connect(MQTT_URL, {
      clientId: `test-${deviceId}-${randomUUID().slice(0, 8)}`,
      username: deviceId,
      password: DEVICE_PASSWORD,
      protocolVersion: 5,
      reconnectPeriod: 0,
      ...(withWill
        ? {
            will: {
              topic: DEVICE_TOPICS.status(DEMO_TENANT, deviceId),
              payload: Buffer.from('offline'),
              qos: 1,
              retain: true,
            },
          }
        : {}),
    });
    client.once('connect', () => resolve(client));
    client.once('error', reject);
  });
