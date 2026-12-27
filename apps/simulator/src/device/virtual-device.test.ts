import { EventEmitter } from 'node:events';
import {
  COMMAND_ACK_STATUS,
  COMMAND_NAMES,
  DEVICE_STATUS,
  DEVICE_TOPICS,
  METRICS,
  metricsFor,
  type IFleetDevice,
  type Metric,
} from '@fleet/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  QOS,
  REBOOT_ACK_GRACE_MS,
  REBOOT_DOWNTIME_MS,
  SHUTDOWN_PUBLISH_TIMEOUT_MS,
} from './constants/device.constants.js';
import { VirtualDevice } from './virtual-device.js';

class FakeMqttClient extends EventEmitter {
  connected = false;
  options = { reconnectPeriod: 2_000 };
  stream = { destroy: vi.fn() };
  publish = vi.fn<(topic: string, body: string, options: object) => void>();
  subscribe = vi.fn();
  publishAsync = vi.fn().mockResolvedValue(undefined);
  endAsync = vi.fn().mockResolvedValue(undefined);
  end = vi.fn();

  acceptConnection(): void {
    this.connected = true;
    this.emit('connect');
  }
}

const mqttMock = vi.hoisted(() => ({ connect: vi.fn() }));
vi.mock('mqtt', () => ({ default: mqttMock }));

const TENANT = 'demo';
const DEVICE: IFleetDevice = {
  id: 'cold-room-01',
  name: 'Cold room 1',
  location: 'Warehouse A',
  kind: 'cold-room',
  rules: [],
};
const FIRST_METRIC: Metric = METRICS.Temperature;
const INTERVAL_MS = 2_000;
const NOW = 1_765_800_000_000;

const publishedTopics = (client: FakeMqttClient): string[] => client.publish.mock.calls.map(([topic]) => topic);

describe('VirtualDevice', () => {
  let client: FakeMqttClient;
  let device: VirtualDevice;

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    client = new FakeMqttClient();
    mqttMock.connect.mockReset().mockReturnValue(client);
    const logger = { info: vi.fn(), warn: vi.fn() };
    device = new VirtualDevice({
      device: DEVICE,
      seed: 0,
      tenant: TENANT,
      mqttUrl: 'mqtt://broker:1883',
      password: 'secret',
      intervalMs: INTERVAL_MS,
      cycleSeconds: 180,
      duplicateEvery: 0,
      invalidEvery: 0,
      startedAt: NOW,
      logger,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('connects with its own credentials and a retained offline Last Will', () => {
    device.powerOn();

    expect(device.connected).toBe(true);
    expect(mqttMock.connect).toHaveBeenCalledWith(
      'mqtt://broker:1883',
      expect.objectContaining({
        clientId: `device-${DEVICE.id}`,
        username: DEVICE.id,
        password: 'secret',
        will: expect.objectContaining({
          topic: DEVICE_TOPICS.status(TENANT, DEVICE.id),
          payload: Buffer.from(DEVICE_STATUS.Offline),
          retain: true,
        }),
      }),
    );
  });

  it('does not open a second connection while it is already on', () => {
    device.powerOn();
    device.powerOn();

    expect(mqttMock.connect).toHaveBeenCalledTimes(1);
  });

  it('announces itself online, subscribes to its commands and sends one reading per metric', () => {
    device.powerOn();
    client.acceptConnection();

    expect(client.publish).toHaveBeenCalledWith(DEVICE_TOPICS.status(TENANT, DEVICE.id), DEVICE_STATUS.Online, {
      qos: QOS.Status,
      retain: true,
    });
    expect(client.subscribe).toHaveBeenCalledWith(DEVICE_TOPICS.command(TENANT, DEVICE.id, '+'), { qos: QOS.Command });
    const telemetry = metricsFor(DEVICE.kind).map((metric) => DEVICE_TOPICS.telemetry(TENANT, DEVICE.id, metric));
    expect(publishedTopics(client)).toEqual([DEVICE_TOPICS.status(TENANT, DEVICE.id), ...telemetry]);
  });

  it('publishes a valid reading on every interval', () => {
    device.powerOn();
    client.acceptConnection();
    client.publish.mockClear();

    vi.advanceTimersByTime(INTERVAL_MS);

    const [topic, body] = client.publish.mock.calls[0] ?? [];
    expect(topic).toBe(DEVICE_TOPICS.telemetry(TENANT, DEVICE.id, FIRST_METRIC));
    expect(JSON.parse(body ?? 'null')).toMatchObject({
      msgId: expect.any(String),
      ts: NOW + INTERVAL_MS,
      value: expect.any(Number),
    });
  });

  it('acks a command on its ack topic', () => {
    device.powerOn();
    client.acceptConnection();
    client.publish.mockClear();

    const command = { commandId: 'c-1', issuedAt: NOW, params: { intervalMs: 5_000 } };
    client.emit(
      'message',
      DEVICE_TOPICS.command(TENANT, DEVICE.id, COMMAND_NAMES.SetInterval),
      Buffer.from(JSON.stringify(command)),
    );

    const ack = client.publish.mock.calls.find(
      ([topic]) => topic === DEVICE_TOPICS.commandAck(TENANT, DEVICE.id, COMMAND_NAMES.SetInterval),
    );
    expect(JSON.parse(ack?.[1] ?? 'null')).toMatchObject({ commandId: 'c-1', status: COMMAND_ACK_STATUS.Done });
    expect(ack?.[2]).toEqual({ qos: QOS.Ack });
  });

  it('publishes offline and closes the session on a clean shutdown', async () => {
    device.powerOn();
    client.acceptConnection();

    await device.shutdown();

    expect(client.publishAsync).toHaveBeenCalledWith(DEVICE_TOPICS.status(TENANT, DEVICE.id), DEVICE_STATUS.Offline, {
      qos: QOS.Status,
      retain: true,
    });
    expect(client.endAsync).toHaveBeenCalledWith(false);
    expect(device.connected).toBe(false);
  });

  it('ends the client at once without publishing when it never reached the broker', async () => {
    device.powerOn();

    await device.shutdown();

    expect(client.end).toHaveBeenCalledWith(true);
    expect(client.publishAsync).not.toHaveBeenCalled();
    expect(client.endAsync).not.toHaveBeenCalled();
    expect(device.connected).toBe(false);
  });

  it('forces the client closed when the offline status is not acknowledged in time', async () => {
    device.powerOn();
    client.acceptConnection();
    client.publishAsync.mockReturnValue(new Promise(() => undefined));

    const stopping = device.shutdown();
    await vi.advanceTimersByTimeAsync(SHUTDOWN_PUBLISH_TIMEOUT_MS);
    await stopping;

    expect(client.publishAsync).toHaveBeenCalledWith(DEVICE_TOPICS.status(TENANT, DEVICE.id), DEVICE_STATUS.Offline, {
      qos: QOS.Status,
      retain: true,
    });
    expect(client.endAsync).toHaveBeenCalledWith(true);
  });

  it('drops the connection without a goodbye when the power is cut, so the broker sends the Last Will', () => {
    device.powerOn();
    client.acceptConnection();
    client.publish.mockClear();

    device.cutPower();
    vi.advanceTimersByTime(INTERVAL_MS * 3);

    expect(client.options.reconnectPeriod).toBe(0);
    expect(client.stream.destroy).toHaveBeenCalled();
    expect(client.end).toHaveBeenCalledWith(true);
    expect(client.publishAsync).not.toHaveBeenCalled();
    expect(client.publish).not.toHaveBeenCalled();
  });

  it('stays off for the reboot downtime after a reboot command', async () => {
    device.powerOn();
    client.acceptConnection();

    device.reboot();
    await vi.advanceTimersByTimeAsync(REBOOT_ACK_GRACE_MS);
    device.powerOn();
    expect(mqttMock.connect).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(REBOOT_DOWNTIME_MS);
    device.powerOn();
    expect(mqttMock.connect).toHaveBeenCalledTimes(2);
  });
});
