import { randomUUID } from 'node:crypto';
import mqtt, { type IClientOptions, type MqttClient } from 'mqtt';
import { DEVICE_STATUS, DEVICE_TOPICS, METRIC_UNITS, metricsFor, sampleValue, type Metric } from '@fleet/contracts';
import { CommandHandler } from './command-handler.js';
import {
  CLIENT_ID_PREFIX,
  COMMAND_WILDCARD,
  DEVICE_LOG_MESSAGES,
  MQTT_PROTOCOL_VERSION,
  QOS,
  REBOOT_ACK_GRACE_MS,
  REBOOT_DOWNTIME_MS,
  RECONNECT_DISABLED,
  RECONNECT_PERIOD_MS,
  SHUTDOWN_PUBLISH_TIMEOUT_MS,
} from './constants/device.constants.js';
import { FaultInjector } from './fault-injector.js';
import type { ICommandAck, ICommandTarget, IVirtualDeviceOptions } from './interfaces/index.js';

export class VirtualDevice implements ICommandTarget {
  private client: MqttClient | null = null;
  private timer: NodeJS.Timeout | null = null;
  private intervalMs: number;
  private offUntil = 0;
  private readonly faults: FaultInjector;
  private readonly commands: CommandHandler;

  constructor(private readonly options: IVirtualDeviceOptions) {
    this.intervalMs = options.intervalMs;
    this.faults = new FaultInjector({ duplicateEvery: options.duplicateEvery, invalidEvery: options.invalidEvery });
    this.commands = new CommandHandler(this, options.logger);
  }

  get id(): string {
    return this.options.device.id;
  }

  get connected(): boolean {
    return this.client !== null;
  }

  powerOn(): void {
    if (this.client || Date.now() < this.offUntil) return;
    const { tenant, mqttUrl, password, logger } = this.options;
    const statusTopic = DEVICE_TOPICS.status(tenant, this.id);

    const connectOptions: IClientOptions = {
      clientId: `${CLIENT_ID_PREFIX}${this.id}`,
      username: this.id,
      password,
      protocolVersion: MQTT_PROTOCOL_VERSION,
      clean: true,
      reconnectPeriod: RECONNECT_PERIOD_MS,
      will: { topic: statusTopic, payload: Buffer.from(DEVICE_STATUS.Offline), qos: QOS.Status, retain: true },
    };

    const client = mqtt.connect(mqttUrl, connectOptions);
    this.client = client;

    client.on('connect', () => {
      logger.info({ deviceId: this.id }, DEVICE_LOG_MESSAGES.Connected);
      client.publish(statusTopic, DEVICE_STATUS.Online, { qos: QOS.Status, retain: true });
      client.subscribe(DEVICE_TOPICS.command(tenant, this.id, COMMAND_WILDCARD), { qos: QOS.Command });
      this.startTelemetry();
    });
    client.on('message', (topic, payload) => this.onCommand(topic, payload));
    client.on('error', (error) =>
      logger.warn({ deviceId: this.id, err: error.message }, DEVICE_LOG_MESSAGES.MqttError),
    );
  }

  async shutdown(): Promise<void> {
    const client = this.detach();
    if (!client) return;
    if (!client.connected) {
      client.end(true);
      return;
    }
    const published = await this.publishOfflineWithin(client, SHUTDOWN_PUBLISH_TIMEOUT_MS);
    await client.endAsync(!published);
  }

  cutPower(): void {
    const client = this.detach();
    if (!client) return;
    this.options.logger.info({ deviceId: this.id }, DEVICE_LOG_MESSAGES.PowerLost);
    client.options.reconnectPeriod = RECONNECT_DISABLED;
    client.stream.destroy();
    client.end(true);
  }

  changeInterval(intervalMs: number): void {
    this.intervalMs = intervalMs;
    this.startTelemetry();
    this.options.logger.info({ deviceId: this.id, intervalMs }, DEVICE_LOG_MESSAGES.IntervalChanged);
  }

  reboot(): void {
    this.options.logger.info({ deviceId: this.id }, DEVICE_LOG_MESSAGES.Rebooting);
    this.offUntil = Date.now() + REBOOT_DOWNTIME_MS;
    setTimeout(() => void this.shutdown(), REBOOT_ACK_GRACE_MS);
  }

  private detach(): MqttClient | null {
    this.stopTelemetry();
    const client = this.client;
    this.client = null;
    return client;
  }

  private async publishOfflineWithin(client: MqttClient, timeoutMs: number): Promise<boolean> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<boolean>((resolve) => {
      timer = setTimeout(() => resolve(false), timeoutMs);
    });
    try {
      return await Promise.race([this.publishOffline(client), timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  private async publishOffline(client: MqttClient): Promise<boolean> {
    try {
      await client.publishAsync(DEVICE_TOPICS.status(this.options.tenant, this.id), DEVICE_STATUS.Offline, {
        qos: QOS.Status,
        retain: true,
      });
      return true;
    } catch {
      return false;
    }
  }

  private startTelemetry(): void {
    this.stopTelemetry();
    this.publishReadings();
    this.timer = setInterval(() => this.publishReadings(), this.intervalMs);
  }

  private stopTelemetry(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private publishReadings(): void {
    const client = this.client;
    if (!client?.connected) return;
    for (const metric of metricsFor(this.options.device.kind)) {
      const body = this.faults.nextFault(metric) ?? this.faults.remember(metric, this.sample(metric));
      client.publish(DEVICE_TOPICS.telemetry(this.options.tenant, this.id, metric), body, { qos: QOS.Telemetry });
    }
  }

  private sample(metric: Metric): string {
    const { device, seed, cycleSeconds, startedAt } = this.options;
    const now = Date.now();
    const value = sampleValue({
      deviceId: this.id,
      kind: device.kind,
      metric,
      elapsedMs: now - startedAt,
      cycleSeconds,
      seed,
    });
    return JSON.stringify({ msgId: randomUUID(), ts: now, value, unit: METRIC_UNITS[metric] });
  }

  private onCommand(topic: string, payload: Buffer): void {
    if (!this.client) return;
    const ack = this.commands.handle(topic, payload);
    if (ack) this.publishAck(ack);
  }

  private publishAck({ name, payload }: ICommandAck): void {
    this.client?.publish(DEVICE_TOPICS.commandAck(this.options.tenant, this.id, name), JSON.stringify(payload), {
      qos: QOS.Ack,
    });
  }
}
