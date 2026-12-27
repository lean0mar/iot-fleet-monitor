import { type LiveEvent, parseLiveEvent } from '@fleet/contracts';

const parseJson = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

export const parseLiveMessage = (type: string, raw: string): LiveEvent | null =>
  parseLiveEvent({ type, data: parseJson(raw) });
