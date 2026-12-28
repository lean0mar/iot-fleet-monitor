import type { QueryKey } from '@tanstack/react-query';
import { LIVE_EVENTS, type LiveEvent, type LiveEventName } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';

const INVALIDATIONS: Readonly<Record<LiveEventName, readonly QueryKey[]>> = {
  [LIVE_EVENTS.Reading]: [],
  [LIVE_EVENTS.Presence]: [$QueryKeys.devices, $QueryKeys.fleetSummary],
  [LIVE_EVENTS.AlertOpened]: [$QueryKeys.alertsAll, $QueryKeys.devices, $QueryKeys.fleetSummary],
  [LIVE_EVENTS.AlertClosed]: [$QueryKeys.alertsAll, $QueryKeys.devices, $QueryKeys.fleetSummary],
  [LIVE_EVENTS.CommandChanged]: [$QueryKeys.commandsAll],
};

export const invalidationsFor = (events: readonly LiveEvent[]): QueryKey[] =>
  events.flatMap((event) => INVALIDATIONS[event.type]);
