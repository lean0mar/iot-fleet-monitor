import { randomUUID } from 'node:crypto';
import type { Metric } from '@fleet/contracts';
import { FAULTS_DISABLED } from '../constants/index.js';
import { INVALID_READING_VALUE } from './constants/device.constants.js';
import type { IFaultInjectorOptions } from './interfaces/index.js';

export class FaultInjector {
  private sent = 0;
  private readonly lastBodies = new Map<Metric, string>();

  constructor(private readonly options: IFaultInjectorOptions) {}

  nextFault(metric: Metric): string | null {
    this.sent += 1;
    const { duplicateEvery, invalidEvery } = this.options;

    if (invalidEvery !== FAULTS_DISABLED && this.sent % invalidEvery === 0) {
      return JSON.stringify({ msgId: randomUUID(), value: INVALID_READING_VALUE });
    }
    if (duplicateEvery !== FAULTS_DISABLED && this.sent % duplicateEvery === 0) {
      return this.lastBodies.get(metric) ?? null;
    }
    return null;
  }

  remember(metric: Metric, body: string): string {
    this.lastBodies.set(metric, body);
    return body;
  }
}
