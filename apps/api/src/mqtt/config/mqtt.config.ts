import type { ConfigService } from '@nestjs/config';
import type { IMqttConfig } from '../interfaces/mqtt-config.interface.js';

export const getMqttConfig = (configService: ConfigService): IMqttConfig => ({
  url: configService.getOrThrow('MQTT_URL'),
  username: configService.getOrThrow('MQTT_USERNAME'),
  password: configService.getOrThrow('MQTT_PASSWORD'),
  clientIdPrefix: configService.getOrThrow('MQTT_CLIENT_ID_PREFIX'),
});
