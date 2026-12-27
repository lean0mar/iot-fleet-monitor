import { READING_WINDOWS } from '@fleet/contracts';
import { vi } from 'vitest';
import { ApiError } from '@/modules/core/api';
import { DEVICE_NOT_FOUND_ERROR } from '../constants';
import { mockGetDeviceReadings } from './mock';

describe('devices mock service', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('rejects with the API error when the device does not exist', async () => {
    const request = mockGetDeviceReadings('missing-device', 'temperature', READING_WINDOWS.FifteenMinutes);
    const assertion = expect(request).rejects.toMatchObject({
      name: 'ApiError',
      status: DEVICE_NOT_FOUND_ERROR.status,
      code: DEVICE_NOT_FOUND_ERROR.code,
    });

    await vi.runOnlyPendingTimersAsync();
    await assertion;
    await expect(request).rejects.toBeInstanceOf(ApiError);
  });
});
