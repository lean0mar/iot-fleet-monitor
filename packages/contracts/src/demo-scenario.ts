import { DEVICE_KINDS, type DeviceKind, METRICS, type Metric } from './fleet.js';
import { MS_PER_SECOND } from './time.js';

export const EXCURSION_DEVICE_ID = 'cold-room-03';
export const POWER_LOSS_DEVICE_ID = 'dock-01';

const DRIFT_PERIOD_MS = 90_000;
const EXCURSION_PEAK_DELTA = 6.5;
const EXCURSION = { rampUpStart: 0.12, peak: 0.35, recovered: 0.6 } as const;
const POWER_LOSS = { start: 0.28, end: 0.5 } as const;
const SAMPLE_DECIMALS = { temperature: 2, other: 1 } as const;

interface IBaseline {
  mean: number;
  noise: number;
  drift: number;
}

const BASELINES: Readonly<Record<DeviceKind, Readonly<Record<Metric, IBaseline>>>> = {
  [DEVICE_KINDS.ColdRoom]: {
    [METRICS.Temperature]: { mean: 4.5, noise: 0.15, drift: 0.4 },
    [METRICS.Humidity]: { mean: 86, noise: 0.8, drift: 2 },
  },
  [DEVICE_KINDS.Freezer]: {
    [METRICS.Temperature]: { mean: -19, noise: 0.25, drift: 0.6 },
    [METRICS.Humidity]: { mean: 60, noise: 1, drift: 3 },
  },
  [DEVICE_KINDS.Ambient]: {
    [METRICS.Temperature]: { mean: 20, noise: 0.2, drift: 1.5 },
    [METRICS.Humidity]: { mean: 48, noise: 1, drift: 5 },
  },
};

export const metricsFor = (kind: DeviceKind): Metric[] =>
  kind === DEVICE_KINDS.Freezer ? [METRICS.Temperature] : [METRICS.Temperature, METRICS.Humidity];

export const cyclePhase = (elapsedMs: number, cycleSeconds: number): number => {
  const cycleMs = cycleSeconds * MS_PER_SECOND;
  return (elapsedMs % cycleMs) / cycleMs;
};

export const excursionDelta = (phase: number): number => {
  if (phase < EXCURSION.rampUpStart || phase >= EXCURSION.recovered) return 0;
  if (phase < EXCURSION.peak) {
    return (EXCURSION_PEAK_DELTA * (phase - EXCURSION.rampUpStart)) / (EXCURSION.peak - EXCURSION.rampUpStart);
  }
  return (EXCURSION_PEAK_DELTA * (EXCURSION.recovered - phase)) / (EXCURSION.recovered - EXCURSION.peak);
};

export const isPoweredOff = (deviceId: string, phase: number): boolean =>
  deviceId === POWER_LOSS_DEVICE_ID && phase >= POWER_LOSS.start && phase < POWER_LOSS.end;

const gaussian = (random: () => number): number => {
  const u = Math.max(random(), Number.EPSILON);
  const v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

const round = (value: number, decimals: number): number => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

export interface ISampleInput {
  deviceId: string;
  kind: DeviceKind;
  metric: Metric;
  elapsedMs: number;
  cycleSeconds: number;
  seed: number;
  random?: () => number;
}

export const sampleValue = ({
  deviceId,
  kind,
  metric,
  elapsedMs,
  cycleSeconds,
  seed,
  random = Math.random,
}: ISampleInput): number => {
  const baseline = BASELINES[kind][metric];
  const slowWave = Math.sin(elapsedMs / DRIFT_PERIOD_MS + seed) * baseline.drift;
  let value = baseline.mean + slowWave + gaussian(random) * baseline.noise;

  if (deviceId === EXCURSION_DEVICE_ID && metric === METRICS.Temperature) {
    value += excursionDelta(cyclePhase(elapsedMs, cycleSeconds));
  }

  return round(value, metric === METRICS.Temperature ? SAMPLE_DECIMALS.temperature : SAMPLE_DECIMALS.other);
};
