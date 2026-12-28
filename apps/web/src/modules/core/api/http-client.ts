import type { IApiErrorResponse } from '@fleet/contracts';
import { $ApiErrorCodes } from './api-errors';

export const API_BASE_URL = '/api';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const isApiErrorBody = (body: unknown): body is IApiErrorResponse =>
  typeof body === 'object' && body !== null && 'code' in body && 'message' in body;

const request = async <T>(path: string, init: RequestInit): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (isApiErrorBody(body)) throw new ApiError(response.status, body.code, body.message);
    throw new ApiError(response.status, $ApiErrorCodes.HttpError, `Request failed with status ${response.status}`);
  }
  return body as T;
};

export const httpGet = <T>(path: string, params?: Record<string, string | number>): Promise<T> => {
  const query = params
    ? `?${new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]))}`
    : '';
  return request<T>(`${path}${query}`, { headers: { Accept: 'application/json' } });
};

export const httpPost = <T>(path: string, payload: object): Promise<T> =>
  request<T>(path, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

export const httpDelete = (path: string): Promise<unknown> => request(path, { method: 'DELETE' });
