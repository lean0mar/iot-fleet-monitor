import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { TELEMETRY_QUEUE } from '../constants/telemetry.constants.js';
import { TelemetryQueueHealthService } from '../services/index.js';

interface IQueueStub {
  backend: { readonly client: Promise<{ status: string }> };
}

const queueWith = (client: () => Promise<{ status: string }>): IQueueStub => ({
  backend: {
    get client(): Promise<{ status: string }> {
      return client();
    },
  },
});

const buildService = async (queue: IQueueStub): Promise<TelemetryQueueHealthService> => {
  const moduleRef = await Test.createTestingModule({
    providers: [TelemetryQueueHealthService, { provide: getQueueToken(TELEMETRY_QUEUE), useValue: queue }],
  }).compile();
  return moduleRef.get(TelemetryQueueHealthService);
};

describe('TelemetryQueueHealthService', () => {
  it('reports up when the queue Redis client is ready', async () => {
    const service = await buildService(queueWith(() => Promise.resolve({ status: 'ready' })));

    await expect(service.isUp()).resolves.toBe(true);
  });

  it('reports down while the queue Redis client is reconnecting', async () => {
    const service = await buildService(queueWith(() => Promise.resolve({ status: 'reconnecting' })));

    await expect(service.isUp()).resolves.toBe(false);
  });

  it('reports down when the queue Redis client cannot be obtained', async () => {
    const service = await buildService(queueWith(() => Promise.reject(new Error('connection refused'))));

    await expect(service.isUp()).resolves.toBe(false);
  });
});
