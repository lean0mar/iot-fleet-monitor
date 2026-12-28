import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ICommandResponse, IDeviceResponse } from '@fleet/contracts';
import { http, HttpResponse } from 'msw';
import { $Endpoints } from '@/modules/core/api';
import { $SearchParams } from '@/modules/core/constants';
import { expectNoAxeViolations } from '@/test/axe';
import { FakeEventSource } from '@/test/fake-event-source';
import { coldRoom, dock, pendingCommand } from '@/test/fixtures';
import { renderDashboard } from '@/test/render-app';
import { apiUrl, DEVICE_COMMANDS_URL_PATTERN, server } from '@/test/server';

const openDevice = async (device: IDeviceResponse): Promise<HTMLElement> => {
  renderDashboard(`/?${$SearchParams.device}=${device.id}`);
  return screen.findByRole('dialog', { name: device.name });
};

const acceptCommands = (): { sent: unknown[]; commands: ICommandResponse[] } => {
  const backend = { sent: [] as unknown[], commands: [] as ICommandResponse[] };
  server.use(
    http.get(DEVICE_COMMANDS_URL_PATTERN, () => HttpResponse.json(backend.commands)),
    http.post(DEVICE_COMMANDS_URL_PATTERN, async ({ request }) => {
      backend.sent.push(await request.json());
      backend.commands = [pendingCommand];
      return HttpResponse.json(pendingCommand, { status: 202 });
    }),
  );
  return backend;
};

describe('DashboardPage: device commands', () => {
  beforeAll(async () => {
    await Promise.all([import('@/screens/DashboardPage'), import('@/modules/devices/components/ReadingsChart')]);
  });

  it('changes the interval and follows the command until the device confirms it', async () => {
    const user = userEvent.setup();
    const backend = acceptCommands();
    const dialog = await openDevice(coldRoom);
    const field = await within(dialog).findByRole('spinbutton', { name: 'Report every (seconds)' });
    expect(field).toHaveValue(2);
    expect(await within(dialog).findByText('No commands sent to this device yet.')).toBeInTheDocument();

    await user.clear(field);
    await user.type(field, '5{Enter}');

    const history = within(dialog).getByRole('region', { name: 'Latest commands' });
    const entry = await within(history).findByRole('listitem');
    expect(entry).toHaveTextContent('Report every 5 s');
    expect(entry).toHaveTextContent('by demo');
    expect(entry).toHaveTextContent('Pending');
    expect(backend.sent).toEqual([{ name: 'set-interval', intervalMs: 5_000 }]);

    const done: ICommandResponse = { ...pendingCommand, status: 'done', resolvedAt: new Date().toISOString() };
    backend.commands = [done];
    server.use(
      http.get(apiUrl($Endpoints.devices), () => HttpResponse.json([{ ...coldRoom, telemetryIntervalMs: 5_000 }])),
    );
    act(() => FakeEventSource.latest().emit('command-changed', done));

    expect(await within(history).findByText('Done')).toBeInTheDocument();
    expect(within(dialog).getByText('Reports every').nextElementSibling).toHaveTextContent('5 s');
  });

  it.each(['0', '61', '2.5', ''])('explains the limits instead of sending an interval of "%s"', async (value) => {
    const user = userEvent.setup();
    const backend = acceptCommands();
    const dialog = await openDevice(coldRoom);
    const field = await within(dialog).findByRole('spinbutton', { name: 'Report every (seconds)' });

    await user.clear(field);
    if (value) await user.type(field, value);
    await user.click(within(dialog).getByRole('button', { name: 'Apply' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Enter a whole number from 1 to 60.');
    expect(field).toBeInvalid();
    expect(backend.sent).toEqual([]);
  });

  it('asks before rebooting, and gives the focus back when the user cancels', async () => {
    const user = userEvent.setup();
    const backend = acceptCommands();
    const dialog = await openDevice(coldRoom);
    const reboot = await within(dialog).findByRole('button', { name: 'Reboot' });

    await user.click(reboot);
    const question = within(dialog).getByRole('group', { name: /^Reboot Cold room 3\?/ });
    expect(within(question).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.click(within(question).getByRole('button', { name: 'Cancel' }));
    expect(question).not.toBeInTheDocument();
    expect(reboot).toHaveFocus();
    expect(backend.sent).toEqual([]);

    await user.click(reboot);
    await user.click(within(dialog).getByRole('button', { name: 'Reboot now' }));
    await waitFor(() => expect(backend.sent).toEqual([{ name: 'reboot' }]));
  });

  it('explains why an offline device cannot be controlled', async () => {
    const user = userEvent.setup();
    const backend = acceptCommands();
    const dialog = await openDevice(dock);

    expect(
      await within(dialog).findByText('The device is offline. You can control it once it is back.'),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Apply' }));
    await user.click(await within(dialog).findByRole('button', { name: 'Reboot' }));

    expect(within(dialog).queryByRole('button', { name: 'Reboot now' })).not.toBeInTheDocument();
    expect(backend.sent).toEqual([]);
  });

  it('says the command was not sent when the device goes offline first', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(DEVICE_COMMANDS_URL_PATTERN, () =>
        HttpResponse.json({ statusCode: 409, code: 'DEVICE_OFFLINE', message: 'offline' }, { status: 409 }),
      ),
    );
    const dialog = await openDevice(coldRoom);

    await user.click(await within(dialog).findByRole('button', { name: 'Apply' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'The device went offline, so the command was not sent.',
    );
  });

  it('shows why a command did not go through', async () => {
    server.use(
      http.get(DEVICE_COMMANDS_URL_PATTERN, () =>
        HttpResponse.json([
          {
            ...pendingCommand,
            name: 'reboot',
            intervalMs: null,
            status: 'expired',
            reason: 'no answer from the device',
          },
        ]),
      ),
    );
    const dialog = await openDevice(coldRoom);

    const entry = await within(within(dialog).getByRole('region', { name: 'Latest commands' })).findByRole('listitem');
    expect(entry).toHaveTextContent(/Reboot.*no answer from the device.*Expired/);
  });

  it('offers a retry when the commands cannot be loaded', async () => {
    server.use(http.get(DEVICE_COMMANDS_URL_PATTERN, () => HttpResponse.json(null, { status: 503 })));
    const dialog = await openDevice(coldRoom);

    expect(await within(dialog).findByText('Commands could not be loaded')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('has no accessibility violations while it asks for confirmation', async () => {
    const user = userEvent.setup();
    const dialog = await openDevice(coldRoom);
    await user.click(await within(dialog).findByRole('button', { name: 'Reboot' }));

    await expectNoAxeViolations();
  });
});
