export interface IFrameBatcher<T> {
  push: (item: T) => void;
  cancel: () => void;
}
