import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { MqttClient } from 'mqtt';
import request from 'supertest';
import { COMMAND_MAX_AGE_MS, COMMAND_NAMES, DEMO_TENANT, DEVICE_TOPICS } from '@fleet/contracts';
import { AppModule } from '@api/app.module.js';
import { configureApp } from '@api/bootstrap/index.js';
import { MqttStatusService } from '@api/mqtt/services/mqtt-status.service.js';
import { PrismaService } from '@api/prisma/prisma.service.js';
import { LOGIN_ATTEMPTS_LIMIT } from '@api/sessions/constants/sessions.constants.js';
import { connectDevice, waitFor } from './utils/integration.js';

const DEVICE_ID = 'freezer-02';
const ROUTE = `/api/devices/${DEVICE_ID}/commands`;

describe('device commands (integration)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let device: MqttClient;
  let session: ReturnType<typeof request.agent>;
  const received: { topic: string; payload: unknown }[] = [];

  const setPresence = async (status: 'online' | 'offline'): Promise<void> => {
    await device.publishAsync(DEVICE_TOPICS.status(DEMO_TENANT, DEVICE_ID), status, { qos: 1, retain: true });
    await waitFor(() => prisma.device.findFirst({ where: { id: DEVICE_ID, online: status === 'online' } }));
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    await configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    const mqttStatus = app.get(MqttStatusService);
    await waitFor(async () => mqttStatus.isConnected);

    session = request.agent(app.getHttpServer());
    await session
      .post('/api/session')
      .send({ username: process.env.DEMO_USERNAME, password: process.env.DEMO_PASSWORD })
      .expect(200);

    device = await connectDevice(DEVICE_ID);
    device.on('message', (topic, payload) => received.push({ topic, payload: JSON.parse(payload.toString()) }));
    await device.subscribeAsync(DEVICE_TOPICS.command(DEMO_TENANT, DEVICE_ID, '+'), { qos: 1 });
  });

  afterAll(async () => {
    await device?.endAsync(true);
    await app?.close();
  });

  it('delivers a command to the device with only its payload and keeps it pending', async () => {
    await setPresence('online');

    const response = await session.post(ROUTE).send({ name: COMMAND_NAMES.SetInterval, intervalMs: 5_000 }).expect(202);

    const { id, issuedAt, status } = response.body;
    expect(status).toBe('pending');
    await waitFor(async () => received.length > 0);
    expect(received).toEqual([
      {
        topic: DEVICE_TOPICS.command(DEMO_TENANT, DEVICE_ID, COMMAND_NAMES.SetInterval),
        payload: { commandId: id, issuedAt: Date.parse(issuedAt), params: { intervalMs: 5_000 } },
      },
    ]);
    expect(await prisma.deviceCommand.findUnique({ where: { id } })).toMatchObject({
      name: 'SET_INTERVAL',
      status: 'PENDING',
      sentBy: process.env.DEMO_USERNAME,
      resolvedAt: null,
    });
  });

  it('rejects a command without a session, or once it is closed', async () => {
    const visitor = request.agent(app.getHttpServer());
    await visitor.post(ROUTE).send({ name: COMMAND_NAMES.Reboot }).expect(401);

    const credentials = { username: process.env.DEMO_USERNAME, password: process.env.DEMO_PASSWORD };
    const signIn = await visitor.post('/api/session').send(credentials).expect(200);
    const stolenCookie = signIn.headers['set-cookie']?.[0]?.split(';')[0] ?? '';
    await visitor.delete('/api/session').expect(204);

    await request(app.getHttpServer())
      .post(ROUTE)
      .set('Cookie', stolenCookie)
      .send({ name: COMMAND_NAMES.Reboot })
      .expect(401);
  });

  it('blocks a client that keeps failing to sign in', async () => {
    const attempt = () =>
      request(app.getHttpServer())
        .post('/api/session')
        .set('X-Forwarded-For', '203.0.113.7')
        .send({ username: 'demo', password: 'wrong-password' });

    for (let count = 0; count < LOGIN_ATTEMPTS_LIMIT; count += 1) await attempt().expect(401);

    await attempt().expect(429);
    await session.get('/api/session').expect(200);
  });

  it('closes the loop: the answer of the device resolves the command and stores its new interval', async () => {
    await setPresence('online');
    const { body } = await session.post(ROUTE).send({ name: COMMAND_NAMES.SetInterval, intervalMs: 7_000 }).expect(202);
    const ackTopic = DEVICE_TOPICS.commandAck(DEMO_TENANT, DEVICE_ID, COMMAND_NAMES.SetInterval);
    const ack = (status: 'done' | 'failed'): string =>
      JSON.stringify({ commandId: body.id, status, ts: Date.now(), reason: 'second answer' });

    await device.publishAsync(ackTopic, ack('done'), { qos: 1 });
    await waitFor(() => prisma.device.findFirst({ where: { id: DEVICE_ID, telemetryIntervalMs: 7_000 } }));
    await device.publishAsync(ackTopic, ack('failed'), { qos: 1 });

    const reboot = await session.post(ROUTE).send({ name: COMMAND_NAMES.Reboot }).expect(202);
    await device.publishAsync(
      DEVICE_TOPICS.commandAck(DEMO_TENANT, DEVICE_ID, COMMAND_NAMES.Reboot),
      JSON.stringify({ commandId: reboot.body.id, status: 'done', ts: Date.now() }),
      { qos: 1 },
    );
    await waitFor(() => prisma.deviceCommand.findFirst({ where: { id: reboot.body.id, status: 'DONE' } }));

    const history = await session.get(ROUTE).expect(200);
    expect(history.body.slice(0, 2)).toMatchObject([
      { id: reboot.body.id, status: 'done' },
      { id: body.id, status: 'done', intervalMs: 7_000, reason: null, resolvedAt: expect.any(String) },
    ]);
  });

  it('expires a command that nobody answered', async () => {
    const { id } = await prisma.deviceCommand.create({
      data: { deviceId: DEVICE_ID, name: 'REBOOT', issuedAt: new Date(Date.now() - COMMAND_MAX_AGE_MS) },
    });

    await waitFor(() =>
      prisma.deviceCommand.findFirst({ where: { id, status: 'EXPIRED', resolvedAt: { not: null } } }),
    );
  });

  it('rejects a command to an offline device and keeps nothing for later', async () => {
    await setPresence('offline');
    const before = await prisma.deviceCommand.count({ where: { deviceId: DEVICE_ID } });

    const response = await session.post(ROUTE).send({ name: COMMAND_NAMES.Reboot }).expect(409);

    expect(response.body.code).toBe('DEVICE_OFFLINE');
    expect(await prisma.deviceCommand.count({ where: { deviceId: DEVICE_ID } })).toBe(before);
  });
});
