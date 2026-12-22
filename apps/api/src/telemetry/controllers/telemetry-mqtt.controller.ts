import { Controller } from '@nestjs/common';
import { Ctx, EventPattern, MqttContext, Payload } from '@nestjs/microservices';
import { BACKEND_SUBSCRIPTIONS } from '@fleet/contracts';
import { MQTT_QOS } from '@api/mqtt/constants/mqtt.constants.js';
import { TelemetryIngestionService } from '../services/telemetry-ingestion.service.js';

@Controller()
export class TelemetryMqttController {
  constructor(private readonly telemetryIngestionService: TelemetryIngestionService) {}

  @EventPattern<string>(BACKEND_SUBSCRIPTIONS.TELEMETRY, { qos: MQTT_QOS.AtMostOnce })
  async onTelemetry(@Payload() payload: unknown, @Ctx() context: MqttContext): Promise<void> {
    await this.telemetryIngestionService.ingest(context.getTopic(), payload);
  }
}
