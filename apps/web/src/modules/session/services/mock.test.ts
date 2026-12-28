import { mockSendDeviceCommand } from '@/modules/commands/services/mock';
import { MOCK_CREDENTIALS } from '@/modules/core/api';
import { mockCloseSession, mockGetSession, mockOpenSession } from './mock';

const REBOOT = { name: 'reboot' } as const;

describe('session in the demo without Docker', () => {
  afterEach(() => sessionStorage.clear());

  it('asks for a session to send a command, like the API', async () => {
    await expect(mockSendDeviceCommand('cold-room-01', REBOOT)).rejects.toMatchObject({ code: 'SESSION_REQUIRED' });

    await mockOpenSession(MOCK_CREDENTIALS);
    await expect(mockGetSession()).resolves.toMatchObject({ username: 'demo' });
    await expect(mockSendDeviceCommand('cold-room-01', REBOOT)).resolves.toMatchObject({ sentBy: 'demo' });

    await mockCloseSession();
    await expect(mockGetSession()).resolves.toEqual({ username: null, expiresAt: null });
  });

  it('rejects wrong credentials', async () => {
    await expect(mockOpenSession({ username: 'demo', password: 'wrong' })).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
    });
  });
});
