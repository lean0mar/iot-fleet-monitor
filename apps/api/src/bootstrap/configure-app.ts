import { Logger as NestLogger, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Transport, type MicroserviceOptions } from '@nestjs/microservices';
import { getCorsConfig } from '@api/config/index.js';
import { getMqttConfig } from '@api/mqtt/config/mqtt.config.js';
import { MQTT_LOGGER_CONTEXT, MQTT_MESSAGES } from '@api/mqtt/constants/mqtt.constants.js';
import { MqttStatusService } from '@api/mqtt/services/mqtt-status.service.js';
import { buildMqttConsumerOptions, isMqttConnectionStatus } from '@api/mqtt/utils/mqtt-options.util.js';
import { applyHttpConventions } from './apply-http-conventions.js';

export const configureApp = async (app: INestApplication): Promise<void> => {
  const configService = app.get(ConfigService);

  applyHttpConventions(app);
  app.enableCors(getCorsConfig(configService));

  const mqttServer = app.connectMicroservice<MicroserviceOptions>(
    { transport: Transport.MQTT, options: buildMqttConsumerOptions(getMqttConfig(configService)) },
    { inheritAppConfig: true },
  );
  const mqttStatus = app.get(MqttStatusService);
  const logger = new NestLogger(MQTT_LOGGER_CONTEXT);
  mqttServer.status.subscribe((status) => {
    if (isMqttConnectionStatus(status)) mqttStatus.update(status);
    logger.log(MQTT_MESSAGES.STATUS_CHANGED(status));
  });

  app.enableShutdownHooks();
  await app.startAllMicroservices();
};
