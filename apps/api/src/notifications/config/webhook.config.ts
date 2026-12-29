import type { ConfigService } from '@nestjs/config';
import type { IWebhookConfig } from '../interfaces/webhook-config.interface.js';

export const getWebhookConfig = (configService: ConfigService): IWebhookConfig => ({
  url: configService.get<string>('ALERT_WEBHOOK_URL') || null,
});
