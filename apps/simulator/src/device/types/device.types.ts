import type { Logger } from 'pino';

export type CommandLogger = Pick<Logger, 'warn'>;

export type DeviceLogger = Pick<Logger, 'info' | 'warn'>;
