import type { ApiTag } from '../types/api-docs.types.js';
import { API_TAGS } from './api-tags.constants.js';

export const TAG_DESCRIPTIONS: Readonly<Record<ApiTag, string>> = {
  [API_TAGS.Devices]: 'The fleet with presence, latest values and threshold rules',
  [API_TAGS.Health]: 'Database and MQTT connectivity for probes',
};
