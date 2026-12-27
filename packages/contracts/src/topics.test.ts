import { describe, expect, it } from 'vitest';
import { DEVICE_TOPICS, parseDeviceTopic } from './topics.js';

describe('parseDeviceTopic', () => {
  it('reads tenant, device and metric from a telemetry topic', () => {
    expect(parseDeviceTopic('v1/demo/devices/cold-room-01/telemetry/temperature')).toEqual({
      tenant: 'demo',
      deviceId: 'cold-room-01',
      channel: 'telemetry',
      name: 'temperature',
      isAck: false,
    });
  });

  it('reads a status topic, which has no name', () => {
    expect(parseDeviceTopic('v1/demo/devices/freezer-01/status')).toMatchObject({
      deviceId: 'freezer-01',
      channel: 'status',
      name: null,
    });
  });

  it('recognises a command ack', () => {
    expect(parseDeviceTopic('v1/demo/devices/dock-01/commands/reboot/ack')).toMatchObject({
      channel: 'commands',
      name: 'reboot',
      isAck: true,
    });
  });

  it.each([
    'v2/demo/devices/d-01/status',
    '/v1/demo/devices/d-01/status',
    'v1/demo/devices/D-01/status',
    'v1/demo/devices/d-01/telemetry',
    'v1/demo/devices/d-01/telemetry/temperature/ack',
    'v1/demo/devices/d-01/status/extra',
    'v1/demo/devices//status',
    'v1/demo/devices/d-01/events/boot',
  ])('rejects %s', (topic) => {
    expect(parseDeviceTopic(topic)).toBeNull();
  });

  it('round-trips the topics it builds', () => {
    const topic = DEVICE_TOPICS.commandAck('demo', 'office-01', 'set-interval');
    expect(parseDeviceTopic(topic)).toMatchObject({ deviceId: 'office-01', name: 'set-interval', isAck: true });
  });
});
