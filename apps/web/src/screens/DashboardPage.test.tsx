import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { METRICS } from '@fleet/contracts';
import { http, HttpResponse } from 'msw';
import { onTestFinished, vi } from 'vitest';
import { $Endpoints } from '@/modules/core/api';
import { $SearchParams } from '@/modules/core/constants';
import { SUMMARY_REFETCH_MS } from '@/modules/fleet/constants/fleet-summary';
import { LIVE_CONNECTION_TIMING } from '@/modules/live/constants';
import { expectNoAxeViolations } from '@/test/axe';
import { coldRoom, dock, paginated, series, summary } from '@/test/fixtures';
import { FakeEventSource } from '@/test/fake-event-source';
import { renderDashboard } from '@/test/render-app';
import { apiUrl, DEVICE_READINGS_URL_PATTERN, server } from '@/test/server';

const ONLINE_DESCRIPTION = /^Online\. .+\. Open details\.$/;

const ALERT_DESCRIPTION = /^Alert\. .+\. Open details\.$/;

const OFFLINE_DESCRIPTION = /^Offline\. .+\. Open details\.$/;

const getDeviceCard = (name: string): HTMLElement => screen.getByRole('article', { name });

const findDeviceCard = (name: string): Promise<HTMLElement> => screen.findByRole('article', { name });

const getCardButton = (name: string): HTMLElement => within(getDeviceCard(name)).getByRole('button', { name });

const findCardButton = async (name: string): Promise<HTMLElement> =>
  within(await findDeviceCard(name)).getByRole('button', { name });

const expectCardState = (name: string, description: RegExp): Promise<void> =>
  vi.waitFor(() => expect(getCardButton(name)).toHaveAccessibleDescription(description));

const COLD_ROOM_SEARCH = `?${$SearchParams.device}=${coldRoom.id}`;

const recordRequests = (): string[] => {
  const paths: string[] = [];
  const record = ({ request }: { request: Request }): void => {
    paths.push(new URL(request.url).pathname);
  };
  server.events.on('request:start', record);
  onTestFinished(() => {
    server.events.removeListener('request:start', record);
  });
  return paths;
};

const FULL_REFRESH = [apiUrl($Endpoints.devices), apiUrl($Endpoints.fleetSummary), apiUrl($Endpoints.alerts)];

const unavailable = () => HttpResponse.json({ statusCode: 503, code: 'X', message: 'down' }, { status: 503 });

describe('DashboardPage', () => {
  beforeAll(async () => {
    await Promise.all([import('@/screens/DashboardPage'), import('@/modules/devices/components/ReadingsChart')]);
  });

  it('shows every device with its state and the active alert', async () => {
    renderDashboard();

    const coldRoomCard = await findDeviceCard(coldRoom.name);
    expect(getCardButton(coldRoom.name)).toHaveAccessibleDescription('Alert. Temperature 9.4 °C. Open details.');
    expect(within(coldRoomCard).getByText('9.4')).toBeInTheDocument();
    expect(getCardButton(dock.name)).toHaveAccessibleDescription(OFFLINE_DESCRIPTION);

    const alerts = screen.getByRole('region', { name: 'Active alerts' });
    expect(await within(alerts).findByText(/Temperature above 8.0 °C/)).toBeInTheDocument();
    expect(within(alerts).getByRole('button', { name: coldRoom.name })).toHaveAccessibleDescription(
      /^Temperature above 8\.0 °C, peak .+ °C/,
    );
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
  });

  it('updates a card from the live stream without refetching', async () => {
    renderDashboard();
    await findCardButton(coldRoom.name);

    act(() => {
      FakeEventSource.latest().emit('reading', {
        deviceId: coldRoom.id,
        metric: METRICS.Temperature,
        value: 7.2,
        recordedAt: new Date().toISOString(),
      });
    });
    expect(await within(getDeviceCard(coldRoom.name)).findByText('7.2')).toBeInTheDocument();

    act(() => {
      FakeEventSource.latest().emit('presence', {
        deviceId: dock.id,
        online: true,
        changedAt: new Date().toISOString(),
      });
    });
    await expectCardState(dock.name, ONLINE_DESCRIPTION);
  });

  it('raises the peak of the open alert when the device reports a higher reading', async () => {
    renderDashboard();
    const alerts = await screen.findByRole('region', { name: 'Active alerts' });
    await within(alerts).findByText('10.1 °C');

    act(() => {
      FakeEventSource.latest().emit('reading', {
        deviceId: coldRoom.id,
        metric: METRICS.Temperature,
        value: 11.3,
        recordedAt: new Date().toISOString(),
      });
    });
    expect(await within(alerts).findByText('11.3 °C')).toBeInTheDocument();
  });

  it('opens the device details from a card and keeps the selection in the URL', async () => {
    const user = userEvent.setup();
    const { router } = renderDashboard();

    await user.click(await findCardButton(coldRoom.name));
    const dialog = await screen.findByRole('dialog', { name: coldRoom.name });
    expect(within(dialog).getByText(/Safe 2 to 8 °C/)).toBeInTheDocument();
    expect(router.state.location.search).toBe(COLD_ROOM_SEARCH);

    await user.click(within(dialog).getByRole('button', { name: 'Close details' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(router.state.location.search).toBe('');
  });

  it('moves focus into the details when they open and back to the card when Escape closes them', async () => {
    const user = userEvent.setup();
    const { router } = renderDashboard();

    const card = await findCardButton(coldRoom.name);
    card.focus();
    await user.keyboard('{Enter}');
    const dialog = await screen.findByRole('dialog', { name: coldRoom.name });
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.keyboard('{Escape}');
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.search).toBe('');
    expect(getCardButton(coldRoom.name)).toHaveFocus();
  });

  it('pushes a history entry when a card opens the details and pops it when they close', async () => {
    const user = userEvent.setup();
    const { router } = renderDashboard();

    await user.click(await findCardButton(coldRoom.name));
    const dialog = await screen.findByRole('dialog', { name: coldRoom.name });
    expect(router.state.historyAction).toBe('PUSH');

    await user.click(within(dialog).getByRole('button', { name: 'Close details' }));
    await vi.waitFor(() => expect(router.state.location.search).toBe(''));
    expect(router.state.historyAction).toBe('POP');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await act(() => router.navigate(1));
    expect(await screen.findByRole('dialog', { name: coldRoom.name })).toBeInTheDocument();
    expect(router.state.location.search).toBe(COLD_ROOM_SEARCH);

    await act(() => router.navigate(-1));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.search).toBe('');
  });

  it('closes the details on Back after opening them from a card', async () => {
    const user = userEvent.setup();
    const { router } = renderDashboard();

    await user.click(await findCardButton(coldRoom.name));
    await screen.findByRole('dialog', { name: coldRoom.name });

    await act(() => router.navigate(-1));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.search).toBe('');
  });

  it('opens the device details straight from a deep link', async () => {
    renderDashboard(`/${COLD_ROOM_SEARCH}`);

    const dialog = await screen.findByRole('dialog', { name: coldRoom.name });
    expect(within(dialog).getByText(/Safe 2 to 8 °C/)).toBeInTheDocument();
  });

  it('says the device does not exist when the link names an unknown one, and lets the user close it', async () => {
    const user = userEvent.setup();
    const { router } = renderDashboard('/?device=ghost-99');

    const dialog = await screen.findByRole('dialog', { name: 'Device not found' });
    expect(within(dialog).getByText('ghost-99')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Close details' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(router.state.location.search).toBe('');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('opens the details with an error and a retry when a deep link arrives while the fleet cannot be loaded', async () => {
    const user = userEvent.setup();
    server.use(http.get(apiUrl($Endpoints.devices), unavailable));
    renderDashboard(`/${COLD_ROOM_SEARCH}`);

    const dialog = await screen.findByRole('dialog', { name: 'Device unavailable' });
    const failure = within(dialog).getByRole('alert');
    expect(within(failure).getByText('The fleet could not be loaded')).toBeInTheDocument();
    expect(within(dialog).getByText(coldRoom.id)).toBeInTheDocument();

    server.resetHandlers();
    await user.click(within(failure).getByRole('button', { name: 'Try again' }));
    const details = await screen.findByRole('dialog', { name: coldRoom.name });
    expect(within(details).getByText(/Safe 2 to 8 °C/)).toBeInTheDocument();
  });

  it('tells the user every reading is in range when there are no active alerts', async () => {
    server.use(http.get(apiUrl($Endpoints.alerts), () => HttpResponse.json(paginated([]))));
    renderDashboard();

    const alerts = await screen.findByRole('region', { name: 'Active alerts' });
    expect(await within(alerts).findByText('All readings are inside their safe range.')).toBeInTheDocument();
  });

  it('explains the failure and offers a retry when the API is down', async () => {
    server.use(http.get(apiUrl($Endpoints.devices), unavailable));
    renderDashboard();

    expect(await screen.findByText('The fleet could not be loaded')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('offers a retry when the fleet summary cannot be loaded', async () => {
    const user = userEvent.setup();
    server.use(http.get(apiUrl($Endpoints.fleetSummary), unavailable));
    renderDashboard();

    const failure = await screen.findByRole('alert');
    expect(within(failure).getByText('Fleet summary could not be loaded')).toBeInTheDocument();

    server.resetHandlers();
    await user.click(within(failure).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('1 / 2')).toBeInTheDocument();
  });

  it('disables the retry button while the retry request is pending', async () => {
    const user = userEvent.setup();
    server.use(http.get(apiUrl($Endpoints.fleetSummary), unavailable));
    renderDashboard();

    const failure = await screen.findByRole('alert');
    expect(within(failure).getByText('Fleet summary could not be loaded')).toBeInTheDocument();

    let release = (): void => undefined;
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(apiUrl($Endpoints.fleetSummary), async () => {
        await released;
        return HttpResponse.json(summary);
      }),
    );
    const retry = within(failure).getByRole('button', { name: 'Try again' });
    expect(retry).toBeEnabled();

    await user.click(retry);
    await vi.waitFor(() => expect(retry).toBeDisabled());
    expect(retry).toHaveAttribute('aria-busy', 'true');

    release();
    expect(await screen.findByText('1 / 2')).toBeInTheDocument();
  });

  it('keeps the last fleet summary on screen when a background refetch fails', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'], shouldAdvanceTime: true });
    renderDashboard();
    expect(await screen.findByText('1 / 2')).toBeInTheDocument();

    let failedRefetches = 0;
    server.use(
      http.get(apiUrl($Endpoints.fleetSummary), () => {
        failedRefetches += 1;
        return unavailable();
      }),
    );
    await act(() => vi.advanceTimersByTimeAsync(SUMMARY_REFETCH_MS));
    await vi.waitFor(() => expect(failedRefetches).toBe(1));

    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    expect(screen.getByText('412')).toBeInTheDocument();
    expect(screen.queryByText('Fleet summary could not be loaded')).not.toBeInTheDocument();
  });

  it('explains that the alert history of a device failed and offers a retry', async () => {
    server.use(
      http.get(apiUrl($Endpoints.alerts), ({ request }) => {
        if (new URL(request.url).searchParams.has('deviceId')) return unavailable();
        return HttpResponse.json(paginated([]));
      }),
    );
    renderDashboard(`/${COLD_ROOM_SEARCH}`);

    const dialog = await screen.findByRole('dialog', { name: coldRoom.name });
    const history = within(dialog).getByRole('region', { name: 'Alert history' });
    expect(await within(history).findByText('History could not be loaded')).toBeInTheDocument();
    expect(within(history).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('switches the metric and the time window of the device chart', async () => {
    const user = userEvent.setup();
    const requested: string[] = [];
    server.use(
      http.get(DEVICE_READINGS_URL_PATTERN, ({ request, params }) => {
        const query = new URL(request.url).searchParams;
        requested.push(`${query.get('metric')}:${query.get('window')}`);
        return HttpResponse.json({
          ...series(String(params.id)),
          metric: query.get('metric'),
          window: query.get('window'),
        });
      }),
    );
    renderDashboard(`/${COLD_ROOM_SEARCH}`);
    const dialog = await screen.findByRole('dialog', { name: coldRoom.name });

    await user.click(within(dialog).getByRole('radio', { name: 'Humidity' }));
    expect(within(dialog).getByRole('radio', { name: 'Humidity' })).toBeChecked();
    expect(await within(dialog).findByText(/Safe below 95 %/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('radio', { name: '1 hour' }));
    expect(within(dialog).getByRole('radio', { name: '1 hour' })).toBeChecked();
    await vi.waitFor(() => expect(requested).toEqual(['temperature:15m', 'humidity:15m', 'humidity:1h']));
  });

  it('never draws the previous metric while the new one loads, and dims the chart while the window changes', async () => {
    const user = userEvent.setup();
    const gates = new Map<string, Promise<void>>();
    const releases = new Map<string, () => void>();
    const hold = (key: string): void => {
      gates.set(key, new Promise<void>((resolve) => releases.set(key, resolve)));
    };
    server.use(
      http.get(DEVICE_READINGS_URL_PATTERN, async ({ request, params }) => {
        const query = new URL(request.url).searchParams;
        await gates.get(`${query.get('metric')}:${query.get('window')}`);
        return HttpResponse.json({
          ...series(String(params.id)),
          metric: query.get('metric'),
          window: query.get('window'),
        });
      }),
    );
    renderDashboard(`/${COLD_ROOM_SEARCH}`);
    const dialog = await screen.findByRole('dialog', { name: coldRoom.name });
    const temperature = await within(dialog).findByRole('figure', { name: 'Temperature readings' });
    expect(temperature).toHaveAttribute('aria-busy', 'false');

    hold('humidity:15m');
    await user.click(within(dialog).getByRole('radio', { name: 'Humidity' }));
    expect(within(dialog).queryByRole('figure')).not.toBeInTheDocument();

    releases.get('humidity:15m')?.();
    const humidity = await within(dialog).findByRole('figure', { name: 'Humidity readings' });
    expect(within(dialog).queryByRole('figure', { name: 'Temperature readings' })).not.toBeInTheDocument();

    hold('humidity:1h');
    await user.click(within(dialog).getByRole('radio', { name: '1 hour' }));
    await vi.waitFor(() => expect(humidity).toHaveAttribute('aria-busy', 'true'));

    releases.get('humidity:1h')?.();
    await vi.waitFor(() => expect(humidity).toHaveAttribute('aria-busy', 'false'));
  });

  it('tells the user the stream is reconnecting and refreshes everything once it is back', async () => {
    renderDashboard();
    await findCardButton(coldRoom.name);

    act(() => FakeEventSource.latest().fail());
    expect(await screen.findByText('Reconnecting')).toBeInTheDocument();

    const requested = recordRequests();
    act(() => FakeEventSource.latest().reopen());
    expect(await screen.findByText('Live')).toBeInTheDocument();
    await vi.waitFor(() => expect(requested).toEqual(expect.arrayContaining(FULL_REFRESH)));
    expect(getCardButton(coldRoom.name)).toBeInTheDocument();
  });

  it('reopens the stream after the browser closes it and refreshes everything once it is back', async () => {
    renderDashboard();
    await findCardButton(coldRoom.name);
    expect(await screen.findByText('Live')).toBeInTheDocument();
    const closed = FakeEventSource.latest();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });

    act(() => closed.drop());
    expect(await screen.findByText('Reconnecting')).toBeInTheDocument();
    expect(FakeEventSource.instances).toHaveLength(0);

    const requested = recordRequests();
    await act(() => vi.advanceTimersByTimeAsync(LIVE_CONNECTION_TIMING.reconnectInitialMs));
    expect(await screen.findByText('Live')).toBeInTheDocument();
    expect(FakeEventSource.latest()).not.toBe(closed);
    await vi.waitFor(() => expect(requested).toEqual(expect.arrayContaining(FULL_REFRESH)));
  });

  it('retries opening the stream when the first attempt fails', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
    FakeEventSource.pendingOpenFailures = 1;
    renderDashboard();

    expect(await screen.findByText('Reconnecting')).toBeInTheDocument();
    expect(FakeEventSource.instances).toHaveLength(0);

    await act(() => vi.advanceTimersByTimeAsync(LIVE_CONNECTION_TIMING.reconnectInitialMs));
    expect(await screen.findByText('Live')).toBeInTheDocument();
    expect(FakeEventSource.instances).toHaveLength(1);
  });

  it('drops live messages that do not match the contract', async () => {
    renderDashboard();
    await expectCardState(coldRoom.name, ALERT_DESCRIPTION);

    act(() => {
      const source = FakeEventSource.latest();
      source.emitRaw('reading', '{not json');
      source.emit('reading', { deviceId: coldRoom.id, metric: METRICS.Temperature, value: 'hot', recordedAt: '' });
      source.emit('reading', { deviceId: coldRoom.id, metric: 'pressure', value: 3, recordedAt: '' });
      source.emit('presence', { deviceId: dock.id, online: true, changedAt: new Date().toISOString() });
    });

    await expectCardState(dock.name, ONLINE_DESCRIPTION);
    expect(within(getDeviceCard(coldRoom.name)).getByText('9.4')).toBeInTheDocument();
    expect(screen.getByText('Waiting for the first reading.')).toBeInTheDocument();
  });

  it('applies a burst of live events in one pass over the cache', async () => {
    renderDashboard();
    await findCardButton(coldRoom.name);
    const requested = recordRequests();

    act(() => {
      const source = FakeEventSource.latest();
      for (const value of [6.1, 6.2, 6.3, 6.4, 6.5]) {
        source.emit('reading', {
          deviceId: coldRoom.id,
          metric: METRICS.Temperature,
          value,
          recordedAt: new Date().toISOString(),
        });
      }
    });

    expect(await within(getDeviceCard(coldRoom.name)).findByText('6.5')).toBeInTheDocument();
    const feed = within(screen.getByRole('region', { name: 'Live MQTT messages' })).getAllByRole('listitem');
    expect(feed).toHaveLength(5);
    expect(feed.at(0)).toHaveTextContent('6.5 °C');
    expect(requested).not.toContain(apiUrl($Endpoints.devices));
  });

  it('has no accessibility violations on the dashboard', async () => {
    renderDashboard();
    await expectCardState(coldRoom.name, ALERT_DESCRIPTION);
    await within(await screen.findByRole('region', { name: 'Active alerts' })).findByText('10.1 °C');

    await expectNoAxeViolations();
  });

  it('has no accessibility violations with the device dialog open', async () => {
    renderDashboard(`/${COLD_ROOM_SEARCH}`);
    const dialog = await screen.findByRole('dialog', { name: coldRoom.name });
    await within(dialog).findByRole('region', { name: 'Alert history' });
    await within(dialog).findByText('No resolved alerts on this device yet.');

    await expectNoAxeViolations();
  });
});
