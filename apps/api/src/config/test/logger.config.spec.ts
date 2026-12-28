import type { ConfigService } from '@nestjs/config';
import pino from 'pino';
import { getLoggerConfig } from '../logger.config.js';

describe('getLoggerConfig', () => {
  it('keeps the session cookie out of the logs', () => {
    const { pinoHttp } = getLoggerConfig({ getOrThrow: () => 'info' } as unknown as ConfigService);
    const lines: string[] = [];
    const redact = pinoHttp && 'redact' in pinoHttp ? pinoHttp.redact : undefined;
    const logger = pino({ redact }, { write: (line: string) => lines.push(line) });

    logger.info({
      req: { headers: { cookie: 'fleet_session=secret-token', host: 'fleet' } },
      res: { headers: { 'set-cookie': 'fleet_session=secret-token' } },
    });

    expect(lines.join('')).toContain('"host":"fleet"');
    expect(lines.join('')).not.toContain('secret-token');
  });
});
