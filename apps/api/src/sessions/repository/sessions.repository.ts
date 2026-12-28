import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { SESSION_KEYS, SESSION_REDIS } from '../constants/sessions.constants.js';
import { SessionsMapper } from '../mappers/sessions.mapper.js';
import type { SessionRecord } from '../types/sessions.types.js';

@Injectable()
export class SessionsRepository implements OnModuleDestroy {
  constructor(@Inject(SESSION_REDIS) private readonly redis: Redis) {}

  async onModuleDestroy(): Promise<void> {
    await Promise.allSettled([this.redis.quit()]);
  }

  async save(tokenHash: string, session: SessionRecord, ttlSeconds: number): Promise<void> {
    await this.redis.set(SESSION_KEYS.session(tokenHash), JSON.stringify(session), 'EX', ttlSeconds);
  }

  async find(tokenHash: string): Promise<SessionRecord | null> {
    return SessionsMapper.toRecord(await this.redis.get(SESSION_KEYS.session(tokenHash)));
  }

  async delete(tokenHash: string): Promise<void> {
    await this.redis.del(SESSION_KEYS.session(tokenHash));
  }

  async countAttempt(client: string, windowSeconds: number): Promise<number> {
    const key = SESSION_KEYS.attempts(client);
    const attempts = await this.redis.incr(key);
    await this.redis.expire(key, windowSeconds, 'NX');
    return attempts;
  }

  async clearAttempts(client: string): Promise<void> {
    await this.redis.del(SESSION_KEYS.attempts(client));
  }
}
