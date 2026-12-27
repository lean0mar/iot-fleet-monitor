import { describe, expect, it } from 'vitest';
import {
  EXCURSION_DEVICE_ID,
  POWER_LOSS_DEVICE_ID,
  cyclePhase,
  excursionDelta,
  isPoweredOff,
  sampleValue,
} from './demo-scenario.js';

const CYCLE_SECONDS = 180;
const noNoise = (): number => 0.5;

describe('scenario', () => {
  it('wraps the phase at the end of every cycle', () => {
    expect(cyclePhase(0, CYCLE_SECONDS)).toBe(0);
    expect(cyclePhase(90_000, CYCLE_SECONDS)).toBe(0.5);
    expect(cyclePhase(180_000 + 45_000, CYCLE_SECONDS)).toBe(0.25);
  });

  it('ramps the excursion up to its peak and back to zero', () => {
    expect(excursionDelta(0)).toBe(0);
    expect(excursionDelta(0.35)).toBeCloseTo(6.5);
    expect(excursionDelta(0.6)).toBe(0);
    expect(excursionDelta(0.2)).toBeGreaterThan(0);
  });

  it('pushes the excursion cold room above the 8 °C threshold and only that one', () => {
    const atPeak = {
      kind: 'cold-room',
      metric: 'temperature',
      elapsedMs: 63_000,
      cycleSeconds: CYCLE_SECONDS,
      seed: 0,
      random: noNoise,
    } as const;
    expect(sampleValue({ ...atPeak, deviceId: EXCURSION_DEVICE_ID })).toBeGreaterThan(8);
    expect(sampleValue({ ...atPeak, deviceId: 'cold-room-01' })).toBeLessThan(8);
  });

  it('cuts power only on the scripted device and only inside its window', () => {
    expect(isPoweredOff(POWER_LOSS_DEVICE_ID, 0.3)).toBe(true);
    expect(isPoweredOff(POWER_LOSS_DEVICE_ID, 0.6)).toBe(false);
    expect(isPoweredOff('office-01', 0.3)).toBe(false);
  });
});
