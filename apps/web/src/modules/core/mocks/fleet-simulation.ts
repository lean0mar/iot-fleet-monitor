import {
  ALERT_STATUS,
  type AlertStatus,
  COMMAND_NAMES,
  COMMAND_STATUS,
  type CommandName,
  cyclePhase,
  DEMO_FLEET,
  DEMO_TENANT,
  evaluateThreshold,
  type IAlertResponse,
  type ICommandResponse,
  type IDeviceResponse,
  type IFleetReadingsResponse,
  type IFleetSummaryResponse,
  type IPaginatedResponse,
  THRESHOLD_ACTIONS,
  type IReadingPoint,
  type IReadingSeriesResponse,
  isPoweredOff,
  LIVE_EVENTS,
  type LiveEvent,
  type Metric,
  metricsFor,
  READING_WINDOW_MS,
  READING_WINDOWS,
  type ReadingWindow,
  sampleValue,
} from '@fleet/contracts';
import { MS_PER_MINUTE, MS_PER_SECOND } from '../constants';
import type { IRawReading, ISimulatedDevice, SimulationListener } from '../interfaces';

const TICK_MS = 1_000;
const DEFAULT_INTERVAL_MS = 2_000;
const COMMAND_ANSWER_MS = 600;
const REBOOT_DOWNTIME_MS = 5_000;
const RECENT_COMMANDS_LIMIT = 10;
const CYCLE_SECONDS = 180;
const STORY_HEAD_START_MS = 30_000;
const SEED_STEP = 1.7;
const RAW_RETENTION_MS = READING_WINDOW_MS[READING_WINDOWS.OneHour];

const BUCKET_MS: Readonly<Record<ReadingWindow, number>> = {
  [READING_WINDOWS.FifteenMinutes]: 10_000,
  [READING_WINDOWS.OneHour]: 30_000,
  [READING_WINDOWS.OneDay]: 10 * MS_PER_MINUTE,
};

const seriesKey = (deviceId: string, metric: Metric): string => `${deviceId}:${metric}`;

export class FleetSimulation {
  private readonly startedAt = Date.now() - STORY_HEAD_START_MS;
  private readonly devices: ISimulatedDevice[];
  private readonly readings = new Map<string, IRawReading[]>();
  private readonly alerts: IAlertResponse[] = [];
  private readonly listeners = new Set<SimulationListener>();
  private readonly commands: ICommandResponse[] = [];
  private alertSequence = 0;

  constructor() {
    const now = new Date().toISOString();
    this.devices = DEMO_FLEET.map((device, index) => ({
      device,
      seed: index * SEED_STEP,
      isOnline: true,
      statusChangedAt: now,
      lastSeenAt: null,
      latest: {},
      intervalMs: DEFAULT_INTERVAL_MS,
      nextReportAt: 0,
      rebootingUntil: 0,
    }));
    this.tick();
    setInterval(() => this.tick(), TICK_MS);
  }

  subscribe(listener: SimulationListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getDevices(): IDeviceResponse[] {
    return this.devices.map((state) => this.toDeviceResponse(state));
  }

  getDevice(id: string): IDeviceResponse | null {
    const state = this.devices.find((candidate) => candidate.device.id === id);
    return state ? this.toDeviceResponse(state) : null;
  }

  getSeries(deviceId: string, metric: Metric, readingWindow: ReadingWindow): IReadingSeriesResponse {
    const state = this.devices.find((candidate) => candidate.device.id === deviceId);
    return {
      deviceId,
      metric,
      window: readingWindow,
      bucketSeconds: BUCKET_MS[readingWindow] / MS_PER_SECOND,
      points: this.buildPoints(deviceId, state, metric, readingWindow),
    };
  }

  getFleetReadings(metric: Metric, readingWindow: ReadingWindow): IFleetReadingsResponse {
    const series: Record<string, IReadingPoint[]> = {};
    for (const state of this.devices) {
      if (!metricsFor(state.device.kind).includes(metric)) continue;
      series[state.device.id] = this.buildPoints(state.device.id, state, metric, readingWindow);
    }
    return { metric, window: readingWindow, bucketSeconds: BUCKET_MS[readingWindow] / MS_PER_SECOND, series };
  }

  getAlerts(status: AlertStatus, page: number, limit: number, deviceId?: string): IPaginatedResponse<IAlertResponse> {
    const matching = this.alerts
      .filter((alert) => alert.status === status && (!deviceId || alert.deviceId === deviceId))
      .sort((a, b) =>
        status === ALERT_STATUS.Open
          ? b.openedAt.localeCompare(a.openedAt)
          : (b.closedAt ?? '').localeCompare(a.closedAt ?? ''),
      );
    const start = (page - 1) * limit;
    return {
      items: matching.slice(start, start + limit).map((alert) => ({ ...alert })),
      total: matching.length,
      page,
      limit,
      totalPages: Math.ceil(matching.length / limit),
    };
  }

  getCommands(deviceId: string): ICommandResponse[] {
    return this.commands
      .filter((command) => command.deviceId === deviceId)
      .slice(-RECENT_COMMANDS_LIMIT)
      .reverse()
      .map((command) => ({ ...command }));
  }

  sendCommand(deviceId: string, name: CommandName, intervalMs: number | null, sentBy: string): ICommandResponse | null {
    const state = this.devices.find((candidate) => candidate.device.id === deviceId);
    if (!state?.isOnline) return null;
    const command: ICommandResponse = {
      id: `mock-command-${this.commands.length + 1}`,
      deviceId,
      name,
      intervalMs,
      status: COMMAND_STATUS.Pending,
      reason: null,
      sentBy,
      issuedAt: new Date().toISOString(),
      resolvedAt: null,
    };
    this.commands.push(command);
    this.emit({ type: LIVE_EVENTS.CommandChanged, data: { ...command } });
    setTimeout(() => this.answer(state, command), COMMAND_ANSWER_MS);
    return { ...command };
  }

  getSummary(): IFleetSummaryResponse {
    const since = Date.now() - MS_PER_MINUTE;
    let readingsLastMinute = 0;
    for (const series of this.readings.values()) {
      readingsLastMinute += series.filter((reading) => reading.t > since).length;
    }
    return {
      devices: this.devices.length,
      online: this.devices.filter((state) => state.isOnline).length,
      openAlerts: this.alerts.filter((alert) => alert.status === ALERT_STATUS.Open).length,
      resolvedAlerts: this.alerts.filter((alert) => alert.status === ALERT_STATUS.Closed).length,
      readingsLastMinute,
    };
  }

  private answer(state: ISimulatedDevice, command: ICommandResponse): void {
    const now = Date.now();
    if (command.intervalMs !== null) {
      state.intervalMs = command.intervalMs;
      state.nextReportAt = now;
    }
    if (command.name === COMMAND_NAMES.Reboot) state.rebootingUntil = now + REBOOT_DOWNTIME_MS;
    Object.assign(command, { status: COMMAND_STATUS.Done, resolvedAt: new Date(now).toISOString() });
    this.emit({ type: LIVE_EVENTS.CommandChanged, data: { ...command } });
  }

  private buildPoints(
    deviceId: string,
    state: ISimulatedDevice | undefined,
    metric: Metric,
    readingWindow: ReadingWindow,
  ): IReadingPoint[] {
    const windowMs = READING_WINDOW_MS[readingWindow];
    const bucketMs = BUCKET_MS[readingWindow];
    const raw = this.readings.get(seriesKey(deviceId, metric)) ?? [];
    const now = Date.now();
    const firstRaw = raw[0]?.t ?? now;
    const points: IReadingPoint[] = [];

    for (let bucket = Math.floor((now - windowMs) / bucketMs) * bucketMs; bucket <= now; bucket += bucketMs) {
      const values = raw
        .filter((reading) => reading.t >= bucket && reading.t < bucket + bucketMs)
        .map((reading) => reading.value);
      if (values.length === 0 && bucket < firstRaw && state) values.push(this.sample(state, metric, bucket));
      if (values.length === 0) continue;
      points.push({
        t: new Date(bucket).toISOString(),
        avg: values.reduce((sum, value) => sum + value, 0) / values.length,
        min: Math.min(...values),
        max: Math.max(...values),
        count: values.length,
      });
    }
    return points;
  }

  private tick(): void {
    const now = Date.now();
    const phase = cyclePhase(now - this.startedAt, CYCLE_SECONDS);

    for (const state of this.devices) {
      const isExpectedOnline = !isPoweredOff(state.device.id, phase) && now >= state.rebootingUntil;
      if (isExpectedOnline !== state.isOnline) this.setPresence(state, isExpectedOnline, now);
      if (!state.isOnline || now < state.nextReportAt - TICK_MS / 2) continue;
      state.nextReportAt = now + state.intervalMs;

      for (const metric of metricsFor(state.device.kind)) {
        this.record(state, metric, this.sample(state, metric, now), now);
      }
    }
  }

  private sample(state: ISimulatedDevice, metric: Metric, at: number): number {
    return sampleValue({
      deviceId: state.device.id,
      kind: state.device.kind,
      metric,
      elapsedMs: at - this.startedAt,
      cycleSeconds: CYCLE_SECONDS,
      seed: state.seed,
    });
  }

  private setPresence(state: ISimulatedDevice, isOnline: boolean, at: number): void {
    state.isOnline = isOnline;
    state.statusChangedAt = new Date(at).toISOString();
    this.emit({
      type: LIVE_EVENTS.Presence,
      data: { deviceId: state.device.id, online: isOnline, changedAt: state.statusChangedAt },
    });
  }

  private record(state: ISimulatedDevice, metric: Metric, value: number, at: number): void {
    const key = seriesKey(state.device.id, metric);
    const series = (this.readings.get(key) ?? []).filter((reading) => reading.t > at - RAW_RETENTION_MS);
    series.push({ t: at, value });
    this.readings.set(key, series);

    const recordedAt = new Date(at).toISOString();
    state.latest = { ...state.latest, [metric]: { value, recordedAt } };
    state.lastSeenAt = recordedAt;
    this.emit({ type: LIVE_EVENTS.Reading, data: { deviceId: state.device.id, metric, value, recordedAt } });
    this.evaluateAlert(state, metric, value, recordedAt);
  }

  private evaluateAlert(state: ISimulatedDevice, metric: Metric, value: number, at: string): void {
    const rule = state.device.rules.find((candidate) => candidate.metric === metric);
    if (!rule) return;
    const open = this.alerts.find(
      (alert) => alert.deviceId === state.device.id && alert.metric === metric && alert.status === ALERT_STATUS.Open,
    );
    const decision = evaluateThreshold(rule, open ?? null, value);

    switch (decision.action) {
      case THRESHOLD_ACTIONS.None:
        return;
      case THRESHOLD_ACTIONS.Open: {
        this.alertSequence += 1;
        const alert: IAlertResponse = {
          id: `mock-alert-${this.alertSequence}`,
          deviceId: state.device.id,
          deviceName: state.device.name,
          metric,
          kind: decision.kind,
          status: ALERT_STATUS.Open,
          threshold: decision.threshold,
          peakValue: value,
          lastValue: value,
          openedAt: at,
          closedAt: null,
        };
        this.alerts.push(alert);
        this.emit({ type: LIVE_EVENTS.AlertOpened, data: { ...alert } });
        return;
      }
      case THRESHOLD_ACTIONS.Update:
        if (open) Object.assign(open, { peakValue: decision.peakValue, lastValue: value });
        return;
      case THRESHOLD_ACTIONS.Close:
        if (!open) return;
        Object.assign(open, { status: ALERT_STATUS.Closed, lastValue: value, closedAt: at });
        this.emit({ type: LIVE_EVENTS.AlertClosed, data: { ...open } });
        return;
    }
  }

  private toDeviceResponse(state: ISimulatedDevice): IDeviceResponse {
    return {
      id: state.device.id,
      tenant: DEMO_TENANT,
      name: state.device.name,
      location: state.device.location,
      kind: state.device.kind,
      online: state.isOnline,
      statusChangedAt: state.statusChangedAt,
      lastSeenAt: state.lastSeenAt,
      telemetryIntervalMs: state.intervalMs,
      latest: structuredClone(state.latest),
      rules: state.device.rules.map((rule) => ({ ...rule })),
      openAlerts: this.alerts.filter(
        (alert) => alert.deviceId === state.device.id && alert.status === ALERT_STATUS.Open,
      ).length,
    };
  }

  private emit(event: LiveEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
