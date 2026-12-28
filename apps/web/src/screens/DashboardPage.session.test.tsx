import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ISessionResponse } from '@fleet/contracts';
import { http, HttpResponse } from 'msw';
import { $Endpoints, NO_SESSION } from '@/modules/core/api';
import { $SearchParams } from '@/modules/core/constants';
import { expectNoAxeViolations } from '@/test/axe';
import { coldRoom, demoSession } from '@/test/fixtures';
import { renderDashboard } from '@/test/render-app';
import { apiUrl, DEVICE_COMMANDS_URL_PATTERN, server } from '@/test/server';

const SESSION_URL = apiUrl($Endpoints.session);

const apiError = (statusCode: number, code: string) =>
  HttpResponse.json({ statusCode, code, message: code }, { status: statusCode });

const fakeSession = (initial: ISessionResponse): { session: ISessionResponse; attempts: unknown[] } => {
  const backend = { session: initial, attempts: [] as unknown[] };
  server.use(
    http.get(SESSION_URL, () => HttpResponse.json(backend.session)),
    http.post(SESSION_URL, async ({ request }) => {
      backend.attempts.push(await request.json());
      backend.session = demoSession;
      return HttpResponse.json(demoSession);
    }),
    http.delete(SESSION_URL, () => {
      backend.session = NO_SESSION;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return backend;
};

const openControls = async (): Promise<HTMLElement> => {
  renderDashboard(`/?${$SearchParams.device}=${coldRoom.id}`);
  const dialog = await screen.findByRole('dialog', { name: coldRoom.name });
  return within(dialog).getByRole('region', { name: 'Controls' });
};

const signIn = async (controls: HTMLElement, password = 'demo-password'): Promise<void> => {
  const user = userEvent.setup();
  await user.type(await within(controls).findByLabelText('User'), 'demo');
  await user.type(within(controls).getByLabelText('Password'), `${password}{Enter}`);
};

describe('DashboardPage: session', () => {
  beforeAll(async () => {
    await Promise.all([import('@/screens/DashboardPage'), import('@/modules/devices/components/ReadingsChart')]);
  });

  it('shows the whole device to a visitor and asks to sign in only for the controls', async () => {
    fakeSession(NO_SESSION);
    const controls = await openControls();

    expect(await within(controls).findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(within(controls).queryByRole('button', { name: 'Reboot' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Latest commands' })).toBeInTheDocument();
    expect(await screen.findByRole('figure', { name: 'Temperature readings' })).toBeInTheDocument();
  });

  it('signs in without leaving the device, and signs out again', async () => {
    const backend = fakeSession(NO_SESSION);
    const controls = await openControls();

    await signIn(controls);

    expect(await within(controls).findByRole('button', { name: 'Reboot' })).toBeInTheDocument();
    expect(within(controls).getByText('Signed in as')).toHaveTextContent('Signed in as demo');
    expect(backend.attempts).toEqual([{ username: 'demo', password: 'demo-password' }]);
    expect(controls).toHaveFocus();
    expect(screen.getByRole('dialog', { name: coldRoom.name })).toBeInTheDocument();

    await userEvent.click(within(controls).getByRole('button', { name: 'Sign out' }));
    expect(await within(controls).findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(controls).toHaveFocus();
  });

  it.each([
    [401, 'INVALID_CREDENTIALS', 'The user or the password is not right.'],
    [429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Wait a minute and try again.'],
    [500, 'INTERNAL_ERROR', 'You could not be signed in. Try again in a moment.'],
  ])('explains a sign in that fails with %i', async (status, code, message) => {
    fakeSession(NO_SESSION);
    server.use(http.post(SESSION_URL, () => apiError(status, code)));
    const controls = await openControls();

    await signIn(controls, 'wrong');

    expect(await within(controls).findByRole('alert')).toHaveTextContent(message);
    expect(within(controls).getByLabelText('Password')).toBeInvalid();
  });

  it('asks for both fields before calling the API', async () => {
    const backend = fakeSession(NO_SESSION);
    const controls = await openControls();

    await userEvent.click(await within(controls).findByRole('button', { name: 'Sign in' }));

    expect(within(controls).getByRole('alert')).toHaveTextContent('Enter the user and the password.');
    expect(backend.attempts).toEqual([]);
  });

  it('says the session expired when a command is rejected, and recovers after signing in', async () => {
    const backend = fakeSession(demoSession);
    server.use(http.post(DEVICE_COMMANDS_URL_PATTERN, () => apiError(401, 'SESSION_REQUIRED')));
    const controls = await openControls();
    const apply = await within(controls).findByRole('button', { name: 'Apply' });
    backend.session = NO_SESSION;

    await userEvent.click(apply);

    expect(await within(controls).findByRole('alert')).toHaveTextContent(
      'Your session has expired, so the command was not sent. Sign in again.',
    );
    expect(controls).toHaveFocus();

    await signIn(controls);
    expect(await within(controls).findByRole('button', { name: 'Reboot' })).toBeInTheDocument();
    await waitFor(() => expect(within(controls).queryByRole('alert')).not.toBeInTheDocument());
  });

  it('keeps the controls when signing out fails, and says so', async () => {
    fakeSession(demoSession);
    server.use(http.delete(SESSION_URL, () => apiError(503, 'HTTP_ERROR')));
    const controls = await openControls();

    await userEvent.click(await within(controls).findByRole('button', { name: 'Sign out' }));

    expect(await within(controls).findByRole('alert')).toHaveTextContent('You are still signed in.');
    expect(within(controls).getByRole('button', { name: 'Reboot' })).toBeInTheDocument();
  });

  it('has no accessibility violations with the sign in form open', async () => {
    fakeSession(NO_SESSION);
    const controls = await openControls();
    await within(controls).findByRole('button', { name: 'Sign in' });

    await expectNoAxeViolations();
  });
});
