import { hostname } from 'node:os';
import {
  MQTT_CLIENT_ROLES,
  MQTT_PROTOCOL_VERSION,
  MQTT_QOS,
  MQTT_RECONNECT_PERIOD_MS,
  MQTT_SESSION_EXPIRY_SECONDS,
  MQTT_STATUS,
} from '../constants/mqtt.constants.js';
import type { IMqttConfig } from '../interfaces/mqtt-config.interface.js';
import { RawPayloadSerializer } from '../serializers/raw-payload.serializer.js';
import {
  buildMqttClientId,
  buildMqttConsumerOptions,
  buildMqttPublisherOptions,
  isMqttConnectionStatus,
} from '../utils/mqtt-options.util.js';

const CONFIG: IMqttConfig = {
  url: 'mqtt://broker:1883',
  username: 'iot-backend',
  password: 'secret',
  clientIdPrefix: 'fleet-api',
};

describe('mqtt options', () => {
  it('builds a client id unique per role and host that survives restarts', () => {
    expect(buildMqttClientId('fleet-api', MQTT_CLIENT_ROLES.Consumer)).toBe(`fleet-api-consumer-${hostname()}`);
  });

  it('builds a persistent MQTT 5 session for the consumer', () => {
    expect(buildMqttConsumerOptions(CONFIG)).toEqual({
      url: CONFIG.url,
      username: CONFIG.username,
      password: CONFIG.password,
      clientId: `fleet-api-consumer-${hostname()}`,
      protocolVersion: MQTT_PROTOCOL_VERSION,
      clean: false,
      properties: { sessionExpiryInterval: MQTT_SESSION_EXPIRY_SECONDS },
      subscribeOptions: { qos: MQTT_QOS.AtLeastOnce },
      reconnectPeriod: MQTT_RECONNECT_PERIOD_MS,
    });
  });

  it('connects the publisher with its own client id and a serializer that sends only the payload', () => {
    expect(buildMqttPublisherOptions(CONFIG)).toMatchObject({
      clientId: `fleet-api-publisher-${hostname()}`,
      protocolVersion: MQTT_PROTOCOL_VERSION,
      serializer: expect.any(RawPayloadSerializer),
    });
  });

  it.each(Object.values(MQTT_STATUS))('recognizes %s as a connection status', (status) => {
    expect(isMqttConnectionStatus(status)).toBe(true);
  });

  it('rejects a status the transport does not define', () => {
    expect(isMqttConnectionStatus('half-open')).toBe(false);
  });
});
