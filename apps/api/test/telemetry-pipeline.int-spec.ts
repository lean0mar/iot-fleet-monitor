import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import mqtt, { type MqttClient } from 'mqtt';
import request from 'supertest';
import { DEMO_TENANT, DEVICE_TOPICS } from '@fleet/contracts';
import { AppModule } from '@api/app.module.js';
import { COMMON_ERRORS } from '@api/common/constants/index.js';
import { configureApp } from '@api/bootstrap/index.js';
import { PrismaService } from '@api/prisma/prisma.service.js';
import { MqttStatusService } from '@api/mqtt/services/mqtt-status.service.js';

const MQTT_URL = process.env.MQTT_URL ?? 'mqtt://localhost:1883';
const DEVICE_PASSWORD = process.env.DEVICE_PASSWORD ?? '';
const ALERT_DEVICE = 'cold-room-01';
const DUPLICATE_DEVICE = 'cold-room-02';
const PRESENCE_DEVICE = 'freezer-01';

const waitFor = async <T>(probe: () => Promise<T | null | undefined | false>, timeoutMs = 15_000): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const result = await probe();
    if (result) return result;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Condition not met within ${timeoutMs} ms`);
};

const connectDevice = (deviceId: string, withWill = false): Promise<MqttClient> =>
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

const reading = (value: number, ts = Date.now(), msgId: string = randomUUID()): string =>
  JSON.stringify({ msgId, ts, value, unit: '°C' });

describe('telemetry pipeline (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const clients: MqttClient[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    const mqttStatus = app.get(MqttStatusService);
    await waitFor(async () => mqttStatus.isConnected);

    await prisma.alert.deleteMany({ where: { deviceId: ALERT_DEVICE } });
    await prisma.deviceMetricLatest.deleteMany({ where: { deviceId: ALERT_DEVICE } });
  });

  afterAll(async () => {
    await Promise.all(clients.map((client) => client.endAsync(true)));
    await app?.close();
  });

  it('stores a reading once even when the device publishes it twice', async () => {
    const device = await connectDevice(DUPLICATE_DEVICE);
    clients.push(device);
    const msgId = randomUUID();
    const body = reading(4.1, Date.now(), msgId);
    const topic = DEVICE_TOPICS.telemetry(DEMO_TENANT, DUPLICATE_DEVICE, 'temperature');

    await device.publishAsync(topic, body, { qos: 1 });
    await device.publishAsync(topic, body, { qos: 1 });
    const sentinel = randomUUID();
    await device.publishAsync(topic, reading(4.2, Date.now() + 1, sentinel), { qos: 1 });

    await waitFor(() => prisma.telemetryReading.findFirst({ where: { msgId: sentinel } }));
    expect(await prisma.telemetryReading.count({ where: { msgId } })).toBe(1);
  });

  it('drops a payload that breaks the contract and keeps consuming', async () => {
    const device = await connectDevice(DUPLICATE_DEVICE);
    clients.push(device);
    const topic = DEVICE_TOPICS.telemetry(DEMO_TENANT, DUPLICATE_DEVICE, 'humidity');
    const badMsgId = randomUUID();
    const sentinel = randomUUID();

    await device.publishAsync(topic, JSON.stringify({ msgId: badMsgId, value: 'wet' }), { qos: 1 });
    await device.publishAsync(topic, 'not json at all', { qos: 1 });
    await device.publishAsync(topic, JSON.stringify({ msgId: sentinel, ts: Date.now(), value: 80 }), { qos: 1 });

    await waitFor(() => prisma.telemetryReading.findFirst({ where: { msgId: sentinel } }));
    expect(await prisma.telemetryReading.count({ where: { msgId: badMsgId } })).toBe(0);
  });

  it('opens an alert above 8 °C and closes it only once the value is back under 7.5 °C', async () => {
    const device = await connectDevice(ALERT_DEVICE);
    clients.push(device);
    const topic = DEVICE_TOPICS.telemetry(DEMO_TENANT, ALERT_DEVICE, 'temperature');
    const start = Date.now();

    for (const [offset, value] of [
      [0, 5],
      [1, 9.4],
      [2, 7.8],
    ] as const) {
      await device.publishAsync(topic, reading(value, start + offset * 1_000), { qos: 1 });
    }
    const open = await waitFor(() =>
      prisma.alert.findFirst({ where: { deviceId: ALERT_DEVICE, closedAt: null, lastValue: 7.8 } }),
    );
    expect(open).toMatchObject({ kind: 'HIGH', threshold: 8, peakValue: 9.4 });

    await device.publishAsync(topic, reading(7.4, start + 3_000), { qos: 1 });
    await waitFor(() => prisma.alert.findFirst({ where: { id: open.id, closedAt: { not: null } } }));

    const response = await request(app.getHttpServer()).get('/api/alerts?status=closed&page=1&limit=20').expect(200);
    expect(response.body).toMatchObject({ page: 1, limit: 20, totalPages: expect.any(Number) });
    expect(response.body.totalPages).toBe(Math.ceil(response.body.total / 20));
    expect(response.body.items).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: open.id, status: 'closed', deviceName: 'Cold room 1' })]),
    );

    const byDevice = await request(app.getHttpServer())
      .get(`/api/alerts?status=closed&deviceId=${DUPLICATE_DEVICE}`)
      .expect(200);
    expect(byDevice.body.items.some((alert: { id: string }) => alert.id === open.id)).toBe(false);
  });

  it('marks a device offline through its Last Will when the connection dies', async () => {
    const device = await connectDevice(PRESENCE_DEVICE, true);
    await device.publishAsync(DEVICE_TOPICS.status(DEMO_TENANT, PRESENCE_DEVICE), 'online', { qos: 1, retain: true });
    await waitFor(() => prisma.device.findFirst({ where: { id: PRESENCE_DEVICE, online: true } }));

    device.stream.destroy();
    device.end(true);

    await waitFor(() => prisma.device.findFirst({ where: { id: PRESENCE_DEVICE, online: false } }));
  });

  it('serves the fleet over HTTP with stable error codes', async () => {
    const devices = await request(app.getHttpServer()).get('/api/devices').expect(200);
    expect(devices.body).toHaveLength(8);

    const missing = await request(app.getHttpServer()).get('/api/devices/nope').expect(404);
    expect(missing.body).toEqual({
      statusCode: 404,
      code: 'DEVICE_NOT_FOUND',
      message: 'Device not found',
      correlationId: expect.any(String),
    });

    const invalid = await request(app.getHttpServer())
      .get('/api/devices/cold-room-01/readings?metric=pressure&window=15m')
      .expect(400);
    expect(invalid.body).toMatchObject({
      code: COMMON_ERRORS.VALIDATION.code,
      message: expect.stringContaining('metric must be one of the following values'),
    });
    const series = await request(app.getHttpServer())
      .get('/api/devices/cold-room-01/readings?metric=temperature&window=15m')
      .expect(200);
    expect(series.body.points.length).toBeGreaterThan(0);
    expect(series.body.points[0]).toEqual({
      t: expect.any(String),
      avg: expect.any(Number),
      min: expect.any(Number),
      max: expect.any(Number),
      count: expect.any(Number),
    });
    expect(series.body.points[0].count).toBeGreaterThan(0);

    const fleetSeries = await request(app.getHttpServer())
      .get('/api/readings?metric=temperature&window=15m')
      .expect(200);
    expect(fleetSeries.body).toMatchObject({ metric: 'temperature', window: '15m', bucketSeconds: 10 });
    expect(fleetSeries.body.series[ALERT_DEVICE].length).toBeGreaterThan(0);

    const health = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(health.body).toEqual({ status: 'ok', checks: { database: true, redis: true, mqtt: 'connected' } });
  });
});
