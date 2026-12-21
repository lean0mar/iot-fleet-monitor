export const METRICS = {
  Temperature: 'temperature',
  Humidity: 'humidity',
} as const;
export type Metric = (typeof METRICS)[keyof typeof METRICS];

const FLEET_MESSAGES = {
  UNKNOWN_METRIC: (value: string): string => `Unknown metric: ${value}`,
} as const;

const KNOWN_METRICS: ReadonlySet<string> = new Set(Object.values(METRICS));

export const isMetric = (value: string | null): value is Metric => value !== null && KNOWN_METRICS.has(value);

export const parseMetric = (value: string): Metric => {
  if (!isMetric(value)) throw new Error(FLEET_MESSAGES.UNKNOWN_METRIC(value));
  return value;
};

export const METRIC_UNITS: Readonly<Record<Metric, string>> = {
  [METRICS.Temperature]: '°C',
  [METRICS.Humidity]: '%',
};

export const DEVICE_KINDS = {
  ColdRoom: 'cold-room',
  Freezer: 'freezer',
  Ambient: 'ambient',
} as const;
export type DeviceKind = (typeof DEVICE_KINDS)[keyof typeof DEVICE_KINDS];

export interface IThresholdRule {
  metric: Metric;
  min: number | null;
  max: number | null;
  hysteresis: number;
}

export interface IFleetDevice {
  id: string;
  name: string;
  location: string;
  kind: DeviceKind;
  rules: readonly IThresholdRule[];
}

export const DEMO_TENANT = 'demo';

const COLD_ROOM_RULES: readonly IThresholdRule[] = [
  { metric: METRICS.Temperature, min: 2, max: 8, hysteresis: 0.5 },
  { metric: METRICS.Humidity, min: null, max: 95, hysteresis: 2 },
];

const FREEZER_RULES: readonly IThresholdRule[] = [{ metric: METRICS.Temperature, min: null, max: -15, hysteresis: 1 }];

const AMBIENT_RULES: readonly IThresholdRule[] = [
  { metric: METRICS.Temperature, min: 10, max: 30, hysteresis: 1 },
  { metric: METRICS.Humidity, min: 20, max: 75, hysteresis: 3 },
];

export const DEMO_FLEET: readonly IFleetDevice[] = [
  {
    id: 'cold-room-01',
    name: 'Cold room 1',
    location: 'Warehouse A',
    kind: DEVICE_KINDS.ColdRoom,
    rules: COLD_ROOM_RULES,
  },
  {
    id: 'cold-room-02',
    name: 'Cold room 2',
    location: 'Warehouse A',
    kind: DEVICE_KINDS.ColdRoom,
    rules: COLD_ROOM_RULES,
  },
  {
    id: 'cold-room-03',
    name: 'Cold room 3',
    location: 'Warehouse B',
    kind: DEVICE_KINDS.ColdRoom,
    rules: COLD_ROOM_RULES,
  },
  {
    id: 'cold-room-04',
    name: 'Cold room 4',
    location: 'Warehouse B',
    kind: DEVICE_KINDS.ColdRoom,
    rules: COLD_ROOM_RULES,
  },
  { id: 'freezer-01', name: 'Freezer 1', location: 'Warehouse A', kind: DEVICE_KINDS.Freezer, rules: FREEZER_RULES },
  { id: 'freezer-02', name: 'Freezer 2', location: 'Warehouse B', kind: DEVICE_KINDS.Freezer, rules: FREEZER_RULES },
  { id: 'dock-01', name: 'Loading dock', location: 'Warehouse A', kind: DEVICE_KINDS.Ambient, rules: AMBIENT_RULES },
  { id: 'office-01', name: 'Office', location: 'Front building', kind: DEVICE_KINDS.Ambient, rules: AMBIENT_RULES },
];
