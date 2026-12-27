import { HttpStatus } from '@nestjs/common';
import { COMMON_ERRORS } from '../constants/index.js';
import { AppException } from '../exceptions/app.exception.js';
import { DeviceIdPipe } from '../pipes/device-id.pipe.js';

describe('DeviceIdPipe', () => {
  const pipe = new DeviceIdPipe();

  it.each(['cold-room-01', 'dock-01', 'x'])('lets %s through unchanged', (id) => {
    expect(pipe.transform(id)).toBe(id);
  });

  it.each(['Cold-Room-01', 'cold_room', 'cold--room', '-cold', 'cold-', 'a/b', ''])(
    'rejects %j with the invalid device id error',
    (id) => {
      const error = (() => {
        try {
          pipe.transform(id);
        } catch (caught) {
          return caught;
        }
        return null;
      })();

      expect(error).toBeInstanceOf(AppException);
      if (!(error instanceof AppException)) throw new Error('Expected an AppException');
      expect(error.code).toBe(COMMON_ERRORS.INVALID_DEVICE_ID.code);
      expect(error.getStatus()).toBe(HttpStatus.BAD_REQUEST);
    },
  );
});
