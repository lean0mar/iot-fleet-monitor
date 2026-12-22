export interface IRetryPolicy {
  attempts: number;
  baseDelayMs: number;
}
