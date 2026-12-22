import { Controller } from '@nestjs/common';
import { Ctx, EventPattern, MqttContext, Payload } from '@nestjs/microservices';
import { BACKEND_SUBSCRIPTIONS } from '@fleet/contracts';
import { MQTT_QOS } from '@api/mqtt/constants/mqtt.constants.js';
import { DevicePresenceService } from '../services/index.js';

@Controller()
export class DevicesMqttController {
  constructor(private readonly devicePresenceService: DevicePresenceService) {}

  @EventPattern<string>(BACKEND_SUBSCRIPTIONS.STATUS, { qos: MQTT_QOS.AtLeastOnce })
  onStatus(@Payload() payload: unknown, @Ctx() context: MqttContext): Promise<void> {
    return this.devicePresenceService.update(context.getTopic(), payload);
  }
}
