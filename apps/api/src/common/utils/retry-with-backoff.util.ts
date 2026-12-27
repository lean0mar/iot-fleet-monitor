import type { IRetryPolicy } from '../interfaces/index.js';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const retryWithBackoff = async <T>(task: () => Promise<T>, policy: IRetryPolicy): Promise<T> => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await task();
    } catch (error) {
      if (attempt >= policy.attempts) throw error;
      await wait(policy.baseDelayMs * 2 ** (attempt - 1));
    }
  }
};
