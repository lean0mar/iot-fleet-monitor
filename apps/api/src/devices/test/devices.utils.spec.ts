import { buildPresenceData } from '../utils/devices.utils.js';

const CHANGED_AT = new Date('2026-12-15T10:00:00.000Z');

describe('devices utils', () => {
  describe('buildPresenceData', () => {
    it('marks the device as seen when it comes online', () => {
      expect(buildPresenceData(true, CHANGED_AT)).toEqual({
        online: true,
        statusChangedAt: CHANGED_AT,
        lastSeenAt: CHANGED_AT,
      });
    });

    it('keeps the last seen time when it goes offline', () => {
      expect(buildPresenceData(false, CHANGED_AT)).toEqual({ online: false, statusChangedAt: CHANGED_AT });
    });
  });
});
