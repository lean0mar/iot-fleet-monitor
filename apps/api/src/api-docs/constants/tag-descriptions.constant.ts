import type { ApiTag } from '../types/api-docs.types.js';
import { API_TAGS } from './api-tags.constants.js';

export const TAG_DESCRIPTIONS: Readonly<Record<ApiTag, string>> = {
  [API_TAGS.Alerts]: 'Threshold alerts: the open ones and the closed history, paginated',
  [API_TAGS.Commands]: 'Orders sent to a device over MQTT and their result',
  [API_TAGS.Devices]: 'The fleet with presence, latest values, threshold rules and open alerts',
  [API_TAGS.Fleet]: 'Fleet-wide counters for the dashboard header',
  [API_TAGS.Health]: 'Database, Redis and MQTT connectivity for probes',
  [API_TAGS.Live]: 'Server-Sent Events stream with readings, presence and alert changes',
  [API_TAGS.Notifications]: 'Alert notifications the webhook did not accept',
  [API_TAGS.Sessions]: 'Sign in and out; only sending commands needs a session',
  [API_TAGS.Telemetry]: 'Downsampled reading series per device and for the whole fleet',
};
