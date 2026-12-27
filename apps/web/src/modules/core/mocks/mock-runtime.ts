import { FleetSimulation } from './fleet-simulation';

const MOCK_LATENCY_MS = 150;

let simulation: FleetSimulation | null = null;

export const getFleetSimulation = (): FleetSimulation => {
  simulation ??= new FleetSimulation();
  return simulation;
};

export const withLatency = <T>(produce: () => T): Promise<T> =>
  new Promise<void>((resolve) => setTimeout(resolve, MOCK_LATENCY_MS)).then(produce);
