import { describe, expect, it } from 'vitest';
import { INVALID_READING_VALUE } from './constants/device.constants.js';
import { FaultInjector } from './fault-injector.js';

describe('FaultInjector', () => {
  it('injects nothing when both rates are zero', () => {
    const faults = new FaultInjector({ duplicateEvery: 0, invalidEvery: 0 });

    for (let index = 0; index < 10; index += 1) expect(faults.nextFault('temperature')).toBeNull();
  });

  it('replays the last body of the same metric on every duplicate slot', () => {
    const faults = new FaultInjector({ duplicateEvery: 2, invalidEvery: 0 });

    expect(faults.nextFault('temperature')).toBeNull();
    faults.remember('temperature', 'first');
    expect(faults.nextFault('temperature')).toBe('first');
  });

  it('does not replay a body of another metric', () => {
    const faults = new FaultInjector({ duplicateEvery: 2, invalidEvery: 0 });

    expect(faults.nextFault('temperature')).toBeNull();
    faults.remember('temperature', 'first');
    expect(faults.nextFault('humidity')).toBeNull();
  });

  it('replays each metric on its own when a device alternates temperature and humidity', () => {
    const faults = new FaultInjector({ duplicateEvery: 2, invalidEvery: 0 });

    expect(faults.nextFault('temperature')).toBeNull();
    faults.remember('temperature', 't-1');
    faults.remember('humidity', 'h-1');
    expect(faults.nextFault('humidity')).toBe('h-1');
    expect(faults.nextFault('temperature')).toBeNull();
    expect(faults.nextFault('temperature')).toBe('t-1');
  });

  it('sends a payload that breaks the contract on every invalid slot', () => {
    const faults = new FaultInjector({ duplicateEvery: 0, invalidEvery: 1 });

    const body = JSON.parse(faults.nextFault('temperature') ?? '{}');
    expect(body).toMatchObject({ value: INVALID_READING_VALUE });
    expect(body).not.toHaveProperty('ts');
  });
});
