import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { $Endpoints, API_BASE_URL } from '@/modules/core/api';
import { coldRoom, dock, fleetReadings, series } from './fixtures';

export const apiUrl = (path: string): string => `${API_BASE_URL}${path}`;

export const DEVICE_READINGS_URL_PATTERN = `${apiUrl($Endpoints.devices)}/:id/readings`;

const handlers = [
  http.get(apiUrl($Endpoints.devices), () => HttpResponse.json([coldRoom, dock])),
  http.get(DEVICE_READINGS_URL_PATTERN, ({ params }) => HttpResponse.json(series(String(params.id)))),
  http.get(apiUrl($Endpoints.readings), () => HttpResponse.json(fleetReadings())),
];

export const server = setupServer(...handlers);
