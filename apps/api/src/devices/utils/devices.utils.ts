import type { PresenceData } from '../types/devices.types.js';

export const buildPresenceData = (online: boolean, changedAt: Date): PresenceData =>
  online ? { online, statusChangedAt: changedAt, lastSeenAt: changedAt } : { online, statusChangedAt: changedAt };
