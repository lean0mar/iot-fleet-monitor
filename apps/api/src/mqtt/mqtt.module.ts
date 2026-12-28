import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { getMqttConfig } from './config/mqtt.config.js';
import { MQTT_PUBLISHER_CLIENT } from './constants/mqtt.constants.js';
import { MqttPublisherService } from './services/mqtt-publisher.service.js';
import { MqttStatusService } from './services/mqtt-status.service.js';
import { buildMqttPublisherOptions } from './utils/mqtt-options.util.js';

@Global()
@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: MQTT_PUBLISHER_CLIENT,
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.MQTT,
          options: buildMqttPublisherOptions(getMqttConfig(configService)),
        }),
      },
    ]),
  ],
  providers: [MqttStatusService, MqttPublisherService],
  exports: [MqttStatusService, MqttPublisherService],
})
export class MqttModule {}
