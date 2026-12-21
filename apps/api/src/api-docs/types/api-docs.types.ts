import type { API_TAGS } from '../constants/index.js';

export type ApiTag = (typeof API_TAGS)[keyof typeof API_TAGS];
