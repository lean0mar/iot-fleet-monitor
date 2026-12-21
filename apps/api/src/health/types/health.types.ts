import type { HEALTH_STATUS } from '../constants/health.constants.js';

export type HealthStatus = (typeof HEALTH_STATUS)[keyof typeof HEALTH_STATUS];
