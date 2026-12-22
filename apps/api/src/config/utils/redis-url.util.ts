import { DEFAULT_REDIS_DB, DEFAULT_REDIS_PORT, REDIS_TLS_PROTOCOL } from '../constants/index.js';
import type { IRedisConfig } from '../interfaces/index.js';

const decode = (value: string): string | undefined => (value ? decodeURIComponent(value) : undefined);

export const parseRedisUrl = (redisUrl: string): IRedisConfig => {
  const url = new URL(redisUrl);
  return {
    host: url.hostname,
    port: Number(url.port || DEFAULT_REDIS_PORT),
    username: decode(url.username),
    password: decode(url.password),
    db: Number(url.pathname.slice(1) || DEFAULT_REDIS_DB),
    tls: url.protocol === REDIS_TLS_PROTOCOL ? {} : undefined,
  };
};
