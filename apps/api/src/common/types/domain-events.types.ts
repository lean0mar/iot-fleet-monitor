import type { IAlertResponse, ICommandResponse, ILivePresence } from '@fleet/contracts';
import type { DOMAIN_EVENTS } from '../constants/index.js';

export type DomainEvent = (typeof DOMAIN_EVENTS)[keyof typeof DOMAIN_EVENTS];

export type PresenceChangedEvent = ILivePresence;
export type AlertChangedEvent = IAlertResponse;
export type CommandChangedEvent = ICommandResponse;
