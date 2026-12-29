import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UnrecoverableError } from 'bullmq';
import { getWebhookConfig } from '../config/webhook.config.js';
import {
  NOTIFICATIONS_MESSAGES,
  RETRYABLE_CLIENT_STATUSES,
  WEBHOOK_TIMEOUT_MS,
} from '../constants/notifications.constants.js';
import type { WebhookMessage } from '../types/notifications.types.js';

@Injectable()
export class WebhookService {
  constructor(private readonly configService: ConfigService) {}

  get isEnabled(): boolean {
    return getWebhookConfig(this.configService).url !== null;
  }

  async send(message: WebhookMessage): Promise<void> {
    const { url } = getWebhookConfig(this.configService);
    if (!url) throw new UnrecoverableError(NOTIFICATIONS_MESSAGES.NO_ADDRESS);

    const status = await this.post(url, message);
    if (status >= 200 && status < 300) return;
    const reason = NOTIFICATIONS_MESSAGES.REJECTED(status);
    const isRetryable = status >= 500 || RETRYABLE_CLIENT_STATUSES.has(status);
    throw isRetryable ? new Error(reason) : new UnrecoverableError(reason);
  }

  private async post(url: string, message: WebhookMessage): Promise<number> {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
        redirect: 'manual',
        signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
      });
      await response.body?.cancel();
      return response.status;
    } catch {
      throw new Error(NOTIFICATIONS_MESSAGES.UNREACHABLE);
    }
  }
}
