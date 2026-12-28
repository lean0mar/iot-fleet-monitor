import type { IAlertResponse } from '@fleet/contracts';
import { vi } from 'vitest';
import { FleetSimulation } from './fleet-simulation';

describe('FleetSimulation', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('plays the scripted story: the cold room alert opens and closes, the dock goes offline and back', () => {
    const simulation = new FleetSimulation();
    expect(simulation.getSummary()).toMatchObject({ devices: 8, online: 8, openAlerts: 0 });

    vi.advanceTimersByTime(30_000);
    const [open] = simulation.getAlerts('open', 1, 10).items;
    expect(open).toMatchObject({ deviceId: 'cold-room-03', metric: 'temperature', kind: 'high', threshold: 8 });
    expect(simulation.getDevice('dock-01')?.online).toBe(false);
    expect(simulation.getDevice('cold-room-03')?.openAlerts).toBe(1);

    vi.advanceTimersByTime(40_000);
    expect(simulation.getAlerts('open', 1, 10).total).toBe(0);
    const [closed] = simulation.getAlerts('closed', 1, 10).items;
    expect(closed?.id).toBe(open?.id);
    expect(closed?.peakValue).toBeGreaterThan(10);
    expect(simulation.getDevice('dock-01')?.online).toBe(true);
  });

  it('answers alerts with the paginated shape of the API', () => {
    const simulation = new FleetSimulation();
    vi.advanceTimersByTime(30_000);
    expect(simulation.getAlerts('open', 1, 10)).toMatchObject({ total: 1, page: 1, limit: 10, totalPages: 1 });
    expect(simulation.getAlerts('open', 2, 10).items).toEqual([]);
  });

  it('emits live events with the same names and shapes as the API stream', () => {
    const simulation = new FleetSimulation();
    const types = new Set<string>();
    simulation.subscribe((event) => types.add(event.type));

    vi.advanceTimersByTime(70_000);
    expect([...types].sort()).toEqual(['alert-closed', 'alert-opened', 'presence', 'reading']);
  });

  it('answers series with history before the simulation started', () => {
    const simulation = new FleetSimulation();
    const series = simulation.getSeries('freezer-01', 'temperature', '24h');
    expect(series.bucketSeconds).toBe(600);
    expect(series.points.length).toBeGreaterThan(100);
  });

  it('answers the readings of the whole fleet in one response, only for devices that report the metric', () => {
    const simulation = new FleetSimulation();
    const temperature = simulation.getFleetReadings('temperature', '15m');
    expect(temperature.bucketSeconds).toBe(10);
    expect(Object.keys(temperature.series)).toHaveLength(8);
    expect(temperature.series['freezer-01']?.length).toBeGreaterThan(0);

    const humidity = simulation.getFleetReadings('humidity', '15m');
    expect(humidity.series['freezer-01']).toBeUndefined();
  });

  it('answers a command and reports with the new interval from then on', () => {
    const simulation = new FleetSimulation();
    const statuses: string[] = [];
    simulation.subscribe((event) => {
      if (event.type === 'command-changed') statuses.push(event.data.status);
    });

    expect(simulation.sendCommand('freezer-01', 'set-interval', 10_000, 'demo')).toMatchObject({ status: 'pending' });
    vi.advanceTimersByTime(1_000);
    expect(statuses).toEqual(['pending', 'done']);
    expect(simulation.getCommands('freezer-01')).toMatchObject([{ status: 'done', intervalMs: 10_000 }]);
    expect(simulation.getDevice('freezer-01')?.telemetryIntervalMs).toBe(10_000);

    let readings = 0;
    simulation.subscribe((event) => {
      if (event.type === 'reading' && event.data.deviceId === 'freezer-01') readings += 1;
    });
    vi.advanceTimersByTime(40_000);
    expect(readings).toBe(4);
  });

  it('takes a device offline while it reboots, and rejects commands until it is back', () => {
    const simulation = new FleetSimulation();

    simulation.sendCommand('freezer-01', 'reboot', null, 'demo');
    vi.advanceTimersByTime(2_000);
    expect(simulation.getDevice('freezer-01')?.online).toBe(false);
    expect(simulation.sendCommand('freezer-01', 'reboot', null, 'demo')).toBeNull();

    vi.advanceTimersByTime(6_000);
    expect(simulation.getDevice('freezer-01')?.online).toBe(true);
  });

  it('hands out copies of its alerts so a caller cannot change the simulation', () => {
    const simulation = new FleetSimulation();
    const opened: IAlertResponse[] = [];
    simulation.subscribe((event) => {
      if (event.type === 'alert-opened') opened.push(event.data);
    });
    vi.advanceTimersByTime(30_000);

    const [returned] = simulation.getAlerts('open', 1, 10).items;
    const [emitted] = opened;
    if (!returned || !emitted) throw new Error('The scripted alert did not open');
    const { id, peakValue } = returned;
    Object.assign(returned, { status: 'closed', peakValue: -1 });
    Object.assign(emitted, { status: 'closed', peakValue: -1 });

    const [stored] = simulation.getAlerts('open', 1, 10).items;
    expect(stored).toMatchObject({ id, status: 'open', peakValue });
    expect(simulation.getSummary().openAlerts).toBe(1);
  });

  it('hands out copies of its devices so a caller cannot change the simulation', () => {
    const simulation = new FleetSimulation();
    const device = simulation.getDevice('freezer-01');
    const temperature = device?.latest.temperature;
    const rule = device?.rules[0];
    if (!device || !temperature || !rule) throw new Error('The demo freezer has no reading or rule');
    const { value } = temperature;
    const { max } = rule;

    temperature.value = 999;
    rule.max = 999;

    const again = simulation.getDevice('freezer-01');
    expect(again?.latest.temperature?.value).toBe(value);
    expect(again?.rules[0]?.max).toBe(max);
  });
});
