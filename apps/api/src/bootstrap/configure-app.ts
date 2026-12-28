import { Logger as NestLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Transport, type MicroserviceOptions } from '@nestjs/microservices';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { setupApiDocs } from '@api/api-docs/utils/index.js';
import { API_PREFIX, TRUSTED_PROXY_HOPS } from '@api/common/constants/index.js';
import { getCorsConfig } from '@api/config/index.js';
import { getMqttConfig } from '@api/mqtt/config/mqtt.config.js';
import { MQTT_LOGGER_CONTEXT, MQTT_MESSAGES } from '@api/mqtt/constants/mqtt.constants.js';
import { MqttStatusService } from '@api/mqtt/services/mqtt-status.service.js';
import { buildMqttConsumerOptions, isMqttConnectionStatus } from '@api/mqtt/utils/mqtt-options.util.js';
import { applyHttpConventions } from './apply-http-conventions.js';

export const configureApp = async (app: NestExpressApplication): Promise<void> => {
  const configService = app.get(ConfigService);

  applyHttpConventions(app);
  app.set('trust proxy', TRUSTED_PROXY_HOPS);
  app.enableCors(getCorsConfig(configService));
  setupApiDocs(app, API_PREFIX);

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
