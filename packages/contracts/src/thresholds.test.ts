import { describe, expect, it } from 'vitest';
import { evaluateThreshold, type IOpenAlertState, THRESHOLD_ACTIONS } from './thresholds.js';

const coldRoom = { min: 2, max: 8, hysteresis: 0.5 };
const highAlert: IOpenAlertState = { id: 'a1', kind: 'high', threshold: 8, peakValue: 9 };
const lowAlert: IOpenAlertState = { id: 'a2', kind: 'low', threshold: 2, peakValue: 1.5 };

describe('evaluateThreshold', () => {
  it('does nothing while the value stays in range', () => {
    expect(evaluateThreshold(coldRoom, null, 5)).toEqual({ action: 'none' });
    expect(evaluateThreshold(coldRoom, null, 8)).toEqual({ action: 'none' });
  });

  it('opens a high alert above max and a low alert below min', () => {
    expect(evaluateThreshold(coldRoom, null, 8.1)).toEqual({ action: 'open', kind: 'high', threshold: 8 });
    expect(evaluateThreshold(coldRoom, null, 1.9)).toEqual({ action: 'open', kind: 'low', threshold: 2 });
  });

  it('keeps a high alert open inside the hysteresis band and tracks the peak', () => {
    expect(evaluateThreshold(coldRoom, highAlert, 7.8)).toEqual({ action: 'update', peakValue: 9 });
    expect(evaluateThreshold(coldRoom, highAlert, 10.2)).toEqual({ action: 'update', peakValue: 10.2 });
  });

  it('closes a high alert only once the value is back below max minus hysteresis', () => {
    expect(evaluateThreshold(coldRoom, highAlert, 7.5)).toEqual({ action: 'close' });
  });

  it('tracks the lowest value of a low alert and closes it above min plus hysteresis', () => {
    expect(evaluateThreshold(coldRoom, lowAlert, 1.2)).toEqual({ action: 'update', peakValue: 1.2 });
    expect(evaluateThreshold(coldRoom, lowAlert, 2.3)).toEqual({ action: 'update', peakValue: 1.5 });
    expect(evaluateThreshold(coldRoom, lowAlert, 2.5)).toEqual({ action: 'close' });
  });

  it('closes an alert whose side of the rule no longer exists', () => {
    expect(evaluateThreshold({ min: null, max: null, hysteresis: 1 }, highAlert, 50)).toEqual({ action: 'close' });
  });

  it('does not flap when the value hovers around the threshold', () => {
    const readings = [7.9, 8.2, 7.9, 8.1, 7.7, 8.3, 7.4];
    let open: IOpenAlertState | null = null;
    let transitions = 0;
    for (const value of readings) {
      const decision = evaluateThreshold(coldRoom, open, value);
      if (decision.action === THRESHOLD_ACTIONS.Open) {
        open = { id: 'x', kind: decision.kind, threshold: decision.threshold, peakValue: value };
        transitions += 1;
      }
      if (decision.action === THRESHOLD_ACTIONS.Close) {
        open = null;
        transitions += 1;
      }
    }
    expect(transitions).toBe(2);
  });
});
