export const MQTT_SESSION_EXPIRY_SECONDS = 300;
export const MQTT_RECONNECT_PERIOD_MS = 2_000;

export const MQTT_PUBLISHER_CLIENT = Symbol('MQTT_PUBLISHER_CLIENT');

export const MQTT_LOGGER_CONTEXT = 'Mqtt';

export const MQTT_STATUS = {
  Disconnected: 'disconnected',
  Reconnecting: 'reconnecting',
  Connected: 'connected',
  Closed: 'closed',
} as const;

export const MQTT_CLIENT_ROLES = { Consumer: 'consumer', Publisher: 'publisher' } as const;

export const MQTT_MESSAGES = {
  STATUS_CHANGED: (status: string): string => `MQTT consumer ${status}`,
} as const;

export const MQTT_PROTOCOL_VERSION = 5;

export const MQTT_QOS = { AtMostOnce: 0, AtLeastOnce: 1 } as const;
