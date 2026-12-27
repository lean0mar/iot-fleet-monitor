import { parseRedisUrl } from '../utils/redis-url.util.js';

describe('parseRedisUrl', () => {
  it('keeps the host and the default port of a plain url', () => {
    expect(parseRedisUrl('redis://localhost')).toEqual({
      host: 'localhost',
      port: 6379,
      username: undefined,
      password: undefined,
      db: 0,
      tls: undefined,
    });
  });

  it('keeps the credentials, the database and tls for rediss', () => {
    expect(parseRedisUrl('rediss://fleet:s%40cret@cache.internal:6380/2')).toEqual({
      host: 'cache.internal',
      port: 6380,
      username: 'fleet',
      password: 's@cret',
      db: 2,
      tls: {},
    });
  });

  it('accepts a password without a username', () => {
    expect(parseRedisUrl('redis://:only-pass@redis:6379')).toMatchObject({
      username: undefined,
      password: 'only-pass',
    });
  });
});
