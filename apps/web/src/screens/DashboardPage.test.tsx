import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { vi } from 'vitest';
import { $Endpoints } from '@/modules/core/api';
import { $SearchParams } from '@/modules/core/constants';
import { expectNoAxeViolations } from '@/test/axe';
import { coldRoom, dock, series } from '@/test/fixtures';
import { renderDashboard } from '@/test/render-app';
import { apiUrl, DEVICE_READINGS_URL_PATTERN, server } from '@/test/server';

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

const unavailable = () => HttpResponse.json({ statusCode: 503, code: 'X', message: 'down' }, { status: 503 });

describe('DashboardPage', () => {
  beforeAll(async () => {
    await Promise.all([import('@/screens/DashboardPage'), import('@/modules/devices/components/ReadingsChart')]);
  });

  it('shows every device with its state', async () => {
    renderDashboard();

    const coldRoomCard = await findDeviceCard(coldRoom.name);
    expect(getCardButton(coldRoom.name)).toHaveAccessibleDescription('Alert. Temperature 9.4 °C. Open details.');
    expect(within(coldRoomCard).getByText('9.4')).toBeInTheDocument();
    expect(getCardButton(dock.name)).toHaveAccessibleDescription(OFFLINE_DESCRIPTION);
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

  it('explains the failure and offers a retry when the API is down', async () => {
    server.use(http.get(apiUrl($Endpoints.devices), unavailable));
    renderDashboard();

    expect(await screen.findByText('The fleet could not be loaded')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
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

  it('has no accessibility violations on the dashboard', async () => {
    renderDashboard();
    await expectCardState(coldRoom.name, ALERT_DESCRIPTION);

    await expectNoAxeViolations();
  });

  it('has no accessibility violations with the device dialog open', async () => {
    renderDashboard(`/${COLD_ROOM_SEARCH}`);
    const dialog = await screen.findByRole('dialog', { name: coldRoom.name });
    await within(dialog).findByRole('figure', { name: 'Temperature readings' });

    await expectNoAxeViolations();
  });
});
