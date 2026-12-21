import { Global, Module } from '@nestjs/common';
import { MqttStatusService } from './services/mqtt-status.service.js';

@Global()
@Module({
  providers: [MqttStatusService],
  exports: [MqttStatusService],
})
export class MqttModule {}
