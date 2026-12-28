import { Test } from '@nestjs/testing';
import { MqttRecord } from '@nestjs/microservices';
import { EMPTY, throwError } from 'rxjs';
import { vi, type Mock } from 'vitest';
import { MQTT_PUBLISHER_CLIENT } from '../constants/mqtt.constants.js';
import { RawPayloadSerializer } from '../serializers/raw-payload.serializer.js';
import { MqttPublisherService } from '../services/mqtt-publisher.service.js';

const TOPIC = 'v1/demo/devices/cold-room-03/commands/reboot';
const PAYLOAD = { commandId: 'c-1', issuedAt: 1, params: {} };

describe('MqttPublisherService', () => {
  let emit: Mock;
  let service: MqttPublisherService;

  beforeEach(async () => {
    emit = vi.fn().mockReturnValue(EMPTY);
    const moduleRef = await Test.createTestingModule({
      providers: [MqttPublisherService, { provide: MQTT_PUBLISHER_CLIENT, useValue: { emit } }],
    }).compile();
    service = moduleRef.get(MqttPublisherService);
  });

  it('publishes with QoS 1, never retained, and lets the broker drop it once it expires', async () => {
    await service.publish(TOPIC, PAYLOAD, 30);

    const [topic, record] = emit.mock.calls[0] ?? [];
    expect(topic).toBe(TOPIC);
    expect(record).toBeInstanceOf(MqttRecord);
    expect(record).toMatchObject({
      data: PAYLOAD,
      options: { qos: 1, retain: false, properties: { messageExpiryInterval: 30 } },
    });
  });

  it('fails when the broker is unreachable', async () => {
    emit.mockReturnValue(throwError(() => new Error('connection lost')));

    await expect(service.publish(TOPIC, PAYLOAD, 30)).rejects.toThrow('connection lost');
  });
});

describe('RawPayloadSerializer', () => {
  it.each([
    ['a record', new MqttRecord(PAYLOAD)],
    ['a plain payload', PAYLOAD],
  ])('sends only the payload of %s, without the framework envelope', (_label, data) => {
    expect(JSON.parse(new RawPayloadSerializer().serialize({ pattern: TOPIC, data }))).toEqual(PAYLOAD);
  });
});
