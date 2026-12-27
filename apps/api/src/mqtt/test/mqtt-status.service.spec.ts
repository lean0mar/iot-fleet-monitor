import { Test } from '@nestjs/testing';
import { MQTT_STATUS } from '../constants/mqtt.constants.js';
import { MqttStatusService } from '../services/mqtt-status.service.js';

describe('MqttStatusService', () => {
  let service: MqttStatusService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ providers: [MqttStatusService] }).compile();
    service = moduleRef.get(MqttStatusService);
  });

  it('starts disconnected', () => {
    expect(service.current).toBe(MQTT_STATUS.Disconnected);
    expect(service.isConnected).toBe(false);
  });

  it('reports connected once the consumer connects', () => {
    service.update(MQTT_STATUS.Connected);

    expect(service.current).toBe(MQTT_STATUS.Connected);
    expect(service.isConnected).toBe(true);
  });

  it.each([MQTT_STATUS.Reconnecting, MQTT_STATUS.Disconnected, MQTT_STATUS.Closed])(
    'stops reporting connected when the consumer moves to %s',
    (status) => {
      service.update(MQTT_STATUS.Connected);
      service.update(status);

      expect(service.current).toBe(status);
      expect(service.isConnected).toBe(false);
    },
  );
});
