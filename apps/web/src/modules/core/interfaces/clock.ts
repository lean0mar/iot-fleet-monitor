export interface IClock {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => number;
}
