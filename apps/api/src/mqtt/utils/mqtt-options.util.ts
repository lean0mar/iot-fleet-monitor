import { hostname } from 'node:os';
import type { MqttOptions } from '@nestjs/microservices';
import type { IMqttConfig } from '../interfaces/mqtt-config.interface.js';
import {
  MQTT_CLIENT_ROLES,
  MQTT_PROTOCOL_VERSION,
  MQTT_QOS,
  MQTT_RECONNECT_PERIOD_MS,
  MQTT_SESSION_EXPIRY_SECONDS,
  MQTT_STATUS,
} from '../constants/mqtt.constants.js';
import { RawPayloadSerializer } from '../serializers/raw-payload.serializer.js';
import type { MqttClientRole, MqttConnectionStatus } from '../types/mqtt.types.js';

const KNOWN_STATUSES: ReadonlySet<string> = new Set(Object.values(MQTT_STATUS));

export const isMqttConnectionStatus = (status: string): status is MqttConnectionStatus => KNOWN_STATUSES.has(status);

export const buildMqttClientId = (prefix: string, role: MqttClientRole): string => `${prefix}-${role}-${hostname()}`;

export const buildMqttConsumerOptions = (config: IMqttConfig): MqttOptions['options'] => ({
  url: config.url,
  username: config.username,
  password: config.password,
  clientId: buildMqttClientId(config.clientIdPrefix, MQTT_CLIENT_ROLES.Consumer),
  protocolVersion: MQTT_PROTOCOL_VERSION,
  clean: false,
  properties: { sessionExpiryInterval: MQTT_SESSION_EXPIRY_SECONDS },
  subscribeOptions: { qos: MQTT_QOS.AtLeastOnce },
  reconnectPeriod: MQTT_RECONNECT_PERIOD_MS,
});

export const buildMqttPublisherOptions = (config: IMqttConfig): MqttOptions['options'] => ({
  url: config.url,
  username: config.username,
  password: config.password,
  clientId: buildMqttClientId(config.clientIdPrefix, MQTT_CLIENT_ROLES.Publisher),
  protocolVersion: MQTT_PROTOCOL_VERSION,
  reconnectPeriod: MQTT_RECONNECT_PERIOD_MS,
  serializer: new RawPayloadSerializer(),
});
