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

export const httpGet = async <T>(path: string, params?: Record<string, string | number>): Promise<T> => {
  const query = params
    ? `?${new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]))}`
    : '';
  const response = await fetch(`${API_BASE_URL}${path}${query}`, { headers: { Accept: 'application/json' } });
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (isApiErrorBody(body)) throw new ApiError(response.status, body.code, body.message);
    throw new ApiError(response.status, $ApiErrorCodes.HttpError, `Request failed with status ${response.status}`);
  }
  return body as T;
};
