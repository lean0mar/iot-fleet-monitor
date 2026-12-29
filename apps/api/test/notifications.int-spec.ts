import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { text } from 'node:stream/consumers';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { MqttClient } from 'mqtt';
import request from 'supertest';
import { DEMO_TENANT, DEVICE_TOPICS, type IAlertResponse } from '@fleet/contracts';
import { AppModule } from '@api/app.module.js';
import { configureApp } from '@api/bootstrap/index.js';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import { MqttStatusService } from '@api/mqtt/services/mqtt-status.service.js';
import type { WebhookMessage } from '@api/notifications/types/notifications.types.js';
import { PrismaService } from '@api/prisma/prisma.service.js';
import { connectDevice, waitFor } from './utils/integration.js';

const WEBHOOK_URL = new URL(process.env.ALERT_WEBHOOK_URL ?? 'http://127.0.0.1:9099/hooks/secret-token');
const DEVICE_ID = 'cold-room-04';
const FAILED_ROUTE = '/api/notifications/failed';

const alertWith = (id: string): IAlertResponse => ({
  id,
  deviceId: DEVICE_ID,
  deviceName: 'Cold room 4',
  metric: 'temperature',
  kind: 'high',
  status: 'open',
  threshold: 8,
  peakValue: 9,
  lastValue: 9,
  openedAt: new Date().toISOString(),
  closedAt: null,
});

describe('alert notifications (integration)', () => {
  let app: NestExpressApplication;
  let receiver: Server;
  let device: MqttClient;
  let session: ReturnType<typeof request.agent>;
  const received: WebhookMessage[] = [];
  const answers = new Map<string, number[]>();

  const receivedFor = (alertId: string): WebhookMessage[] => received.filter(({ alert }) => alert.id === alertId);

  const openAlert = (statuses: number[]): string => {
    const id = randomUUID();
    answers.set(id, statuses);
    app.get(EventEmitter2).emit(DOMAIN_EVENTS.AlertOpened, alertWith(id));
    return id;
  };

  beforeAll(async () => {
    receiver = createServer(async (incoming, response) => {
      const message = JSON.parse(await text(incoming)) as WebhookMessage;
      received.push(message);
      response.writeHead(answers.get(message.alert.id)?.shift() ?? 204).end();
    });
    await new Promise<void>((resolve) => receiver.listen(Number(WEBHOOK_URL.port), WEBHOOK_URL.hostname, resolve));

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    await configureApp(app);
    await app.init();
    const mqttStatus = app.get(MqttStatusService);
    await waitFor(async () => mqttStatus.isConnected);
    await app.get(PrismaService).alert.deleteMany({ where: { deviceId: DEVICE_ID } });
    await app.get(PrismaService).deviceMetricLatest.deleteMany({ where: { deviceId: DEVICE_ID } });

    session = request.agent(app.getHttpServer());
    await session
      .post('/api/session')
      .send({ username: process.env.DEMO_USERNAME, password: process.env.DEMO_PASSWORD })
      .expect(200);
    device = await connectDevice(DEVICE_ID);
  });

  afterAll(async () => {
    await device?.endAsync(true);
    await app?.close();
    receiver?.closeAllConnections();
    await new Promise((resolve) => receiver?.close(resolve));
  });

  it('tells the webhook when a real alert opens and when it closes', async () => {
    const topic = DEVICE_TOPICS.telemetry(DEMO_TENANT, DEVICE_ID, 'temperature');
    const start = Date.now();
    for (const [offset, value] of [
      [0, 9.4],
      [40_000, 5],
    ] as const) {
      const reading = { msgId: randomUUID(), ts: start + offset, value };
      await device.publishAsync(topic, JSON.stringify(reading), { qos: 1 });
    }

    const texts = await waitFor(async () => {
      const mine = received.filter(({ text: message }) => message.includes('Cold room 4') && /9\.4 °C/.test(message));
      return mine.length === 2 && mine.map(({ text: message }) => message).sort();
    });
    expect(texts).toEqual(
      [
        '🔴 Cold room 4: temperature at 9.4 °C, above its limit of 8.0 °C',
        '🟢 Cold room 4: temperature back in range after 40 s, peak 9.4 °C',
      ].sort(),
    );
  });

  it('tries again with the same id when the webhook is down', async () => {
    const id = openAlert([503]);

    await waitFor(async () => receivedFor(id).length === 2);

    const [first, second] = receivedFor(id);
    expect(second?.id).toBe(first?.id);
  });

  it('keeps a rejected notification with its reason, and sends it again on request', async () => {
    const id = openAlert([410]);

    const failed = await waitFor(async () => {
      const { body } = await session.get(FAILED_ROUTE).expect(200);
      return body.find((notification: { id: string }) => notification.id.startsWith(id));
    });
    expect(failed).toMatchObject({ deviceId: DEVICE_ID, attempts: 1, reason: 'the webhook answered 410' });
    expect(JSON.stringify(failed)).not.toContain('secret-token');
    expect(receivedFor(id)).toHaveLength(1);

    await session.post(`${FAILED_ROUTE}/retry`).expect(202);

    await waitFor(async () => receivedFor(id).length === 2);
  });
});
