import { describe, expect, it, vi } from 'vitest';

import { UnauthenticatedError } from '@tupaia/utils';
import { oneTimeLogin } from '../../authSession/handlers';

const buildRequest = error => ({
  authenticator: { authenticateOneTimeLogin: vi.fn().mockRejectedValue(error) },
  body: { token: 'token' },
  models: {},
});

const buildResponse = () => {
  const res = { status: vi.fn(), send: vi.fn() };
  res.status.mockReturnValue(res);
  return res;
};

describe('oneTimeLogin', () => {
  it('responds 401 when the token is rejected', async () => {
    const res = buildResponse();

    await oneTimeLogin(buildRequest(new UnauthenticatedError('No one time login found')), res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.send).toHaveBeenCalledWith({ error: 'No one time login found' });
  });

  it('rethrows errors that are not a rejected token', async () => {
    const res = buildResponse();
    const error = new Error('Connection terminated');

    await expect(oneTimeLogin(buildRequest(error), res)).rejects.toThrow(error);
    expect(res.status).not.toHaveBeenCalled();
  });
});
