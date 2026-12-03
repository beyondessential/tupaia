import { describe, beforeAll, afterAll, vi } from 'vitest';
import { nanoid } from 'nanoid';
import { refreshToken } from './Authenticator.fixtures';
import { testAuthenticatePassword } from './testAuthenticatePassword';
import { testAuthenticateOneTimeLogin } from './testAuthenticateOneTimeLogin';
import { testAuthenticateRefreshToken } from './testAuthenticateRefreshToken';

vi.mock('nanoid');
nanoid.mockReturnValue(refreshToken);

beforeAll(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2020, 3, 1));
});

afterAll(() => {
  vi.useRealTimers();
});

describe('Authenticator', () => {
  describe('authenticatePassword', testAuthenticatePassword);

  describe('authenticateRefreshToken', testAuthenticateRefreshToken);

  describe('authenticateOneTimeLogin', testAuthenticateOneTimeLogin);
});
