import { Controller } from '@nestjs/common';
import { Ctx, EventPattern, MqttContext, Payload } from '@nestjs/microservices';
import { BACKEND_SUBSCRIPTIONS } from '@fleet/contracts';
import { MQTT_QOS } from '@api/mqtt/constants/mqtt.constants.js';
import { CommandResultsService } from '../services/index.js';

@Controller()
export class CommandsMqttController {
  constructor(private readonly commandResultsService: CommandResultsService) {}

  @EventPattern<string>(BACKEND_SUBSCRIPTIONS.COMMAND_ACKS, { qos: MQTT_QOS.AtLeastOnce })
  onAck(@Payload() payload: unknown, @Ctx() context: MqttContext): Promise<void> {
    return this.commandResultsService.acknowledge(context.getTopic(), payload);
  }
}
