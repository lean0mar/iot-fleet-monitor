import { z } from 'zod';
import { ALERT_STATUS, COMMAND_STATUS, type IAlertResponse, type ICommandResponse } from './api.js';
import { COMMAND_NAMES } from './device-payloads.js';
import { METRICS, type Metric } from './fleet.js';
import { ALERT_KINDS } from './thresholds.js';

export const LIVE_EVENTS = {
  Reading: 'reading',
  Presence: 'presence',
  AlertOpened: 'alert-opened',
  AlertClosed: 'alert-closed',
  CommandChanged: 'command-changed',
} as const;
export type LiveEventName = (typeof LIVE_EVENTS)[keyof typeof LIVE_EVENTS];

export interface ILiveReading {
  deviceId: string;
  metric: Metric;
  value: number;
  recordedAt: string;
}

export interface ILivePresence {
  deviceId: string;
  online: boolean;
  changedAt: string;
}

export type LiveEvent =
  | { type: typeof LIVE_EVENTS.Reading; data: ILiveReading }
  | { type: typeof LIVE_EVENTS.Presence; data: ILivePresence }
  | { type: typeof LIVE_EVENTS.AlertOpened; data: IAlertResponse }
  | { type: typeof LIVE_EVENTS.AlertClosed; data: IAlertResponse }
  | { type: typeof LIVE_EVENTS.CommandChanged; data: ICommandResponse };

const MetricSchema = z.enum(Object.values(METRICS));

const LiveReadingSchema = z.object({
  deviceId: z.string(),
  metric: MetricSchema,
  value: z.number(),
  recordedAt: z.string(),
}) satisfies z.ZodType<ILiveReading>;

const LivePresenceSchema = z.object({
  deviceId: z.string(),
  online: z.boolean(),
  changedAt: z.string(),
}) satisfies z.ZodType<ILivePresence>;

const AlertSchema = z.object({
  id: z.string(),
  deviceId: z.string(),
  deviceName: z.string(),
  metric: MetricSchema,
  kind: z.enum(Object.values(ALERT_KINDS)),
  status: z.enum(Object.values(ALERT_STATUS)),
  threshold: z.number(),
  peakValue: z.number(),
  lastValue: z.number(),
  openedAt: z.string(),
  closedAt: z.string().nullable(),
}) satisfies z.ZodType<IAlertResponse>;

const CommandSchema = z.object({
  id: z.string(),
  deviceId: z.string(),
  name: z.enum(Object.values(COMMAND_NAMES)),
  intervalMs: z.number().nullable(),
  status: z.enum(Object.values(COMMAND_STATUS)),
  reason: z.string().nullable(),
  sentBy: z.string().nullable(),
  issuedAt: z.string(),
  resolvedAt: z.string().nullable(),
}) satisfies z.ZodType<ICommandResponse>;

export const LiveEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal(LIVE_EVENTS.Reading), data: LiveReadingSchema }),
  z.object({ type: z.literal(LIVE_EVENTS.Presence), data: LivePresenceSchema }),
  z.object({ type: z.literal(LIVE_EVENTS.AlertOpened), data: AlertSchema }),
  z.object({ type: z.literal(LIVE_EVENTS.AlertClosed), data: AlertSchema }),
  z.object({ type: z.literal(LIVE_EVENTS.CommandChanged), data: CommandSchema }),
]);

export const parseLiveEvent = (value: unknown): LiveEvent | null => {
  const parsed = LiveEventSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
};
