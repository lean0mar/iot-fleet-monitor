import { Inject, Injectable } from '@nestjs/common';
import { type ClientProxy, MqttRecordBuilder } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';
import { MQTT_PUBLISHER_CLIENT, MQTT_QOS } from '../constants/mqtt.constants.js';

@Injectable()
export class MqttPublisherService {
  constructor(@Inject(MQTT_PUBLISHER_CLIENT) private readonly client: ClientProxy) {}

  async publish(topic: string, payload: object, expirySeconds: number): Promise<void> {
    const record = new MqttRecordBuilder(payload)
      .setQoS(MQTT_QOS.AtLeastOnce)
      .setRetain(false)
      .setProperties({ messageExpiryInterval: expirySeconds })
      .build();
    await lastValueFrom(this.client.emit(topic, record), { defaultValue: undefined });
  }
}
