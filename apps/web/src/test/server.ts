import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ALERT_STATUS } from '@fleet/contracts';
import { ALERTS_FIRST_PAGE, ALERTS_PANEL_LIMIT } from '@/modules/alerts/constants';
import { $Endpoints, API_BASE_URL } from '@/modules/core/api';
import { coldRoom, demoSession, dock, fleetReadings, openAlert, paginated, series, summary } from './fixtures';

export const apiUrl = (path: string): string => `${API_BASE_URL}${path}`;

export const DEVICE_COMMANDS_URL_PATTERN = `${apiUrl($Endpoints.devices)}/:id/commands`;

export const DEVICE_READINGS_URL_PATTERN = `${apiUrl($Endpoints.devices)}/:id/readings`;

const handlers = [
  http.get(apiUrl($Endpoints.devices), () => HttpResponse.json([coldRoom, dock])),
  http.get(DEVICE_READINGS_URL_PATTERN, ({ params }) => HttpResponse.json(series(String(params.id)))),
  http.get(DEVICE_COMMANDS_URL_PATTERN, () => HttpResponse.json([])),
  http.get(apiUrl($Endpoints.readings), () => HttpResponse.json(fleetReadings())),
  http.get(apiUrl($Endpoints.session), () => HttpResponse.json(demoSession)),
  http.get(apiUrl($Endpoints.fleetSummary), () => HttpResponse.json(summary)),
  http.get(apiUrl($Endpoints.alerts), ({ request }) => {
    const query = new URL(request.url).searchParams;
    const items = query.get('status') === ALERT_STATUS.Open ? [openAlert] : [];
    const page = Number(query.get('page') ?? ALERTS_FIRST_PAGE);
    const limit = Number(query.get('limit') ?? ALERTS_PANEL_LIMIT);
    return HttpResponse.json(paginated(items, page, limit));
  }),
];

export const server = setupServer(...handlers);
