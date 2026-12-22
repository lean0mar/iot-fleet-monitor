import type { ConnectionOptions } from 'node:tls';

export interface IRedisConfig {
  host: string;
  port: number;
  username?: string;
  password?: string;
  db: number;
  tls?: ConnectionOptions;
}
