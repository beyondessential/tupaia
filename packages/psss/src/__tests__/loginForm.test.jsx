import { describe, it, expect, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import React from 'react';
import { loginUser } from '../api';
import { LoginForm } from '../containers';
import { render } from '../utils/test-utils';

// Like an automock, which browser mode can’t do for a module of `export *`s
vi.mock('../api', async importOriginal => {
  const api = await importOriginal();
  return Object.fromEntries(
    Object.entries(api).map(([name, value]) => [
      name,
      typeof value === 'function' ? vi.fn() : value,
    ]),
  );
});

describe('login form', () => {
  const testData = {
    email: 'tupaia@gmail.com',
    password: 'password123',
  };

  it('submits a login form with email and password field', async () => {
    loginUser.mockResolvedValueOnce({ user: { name: 'tupaia' } });
    render(<LoginForm />);

    await userEvent.fill(page.getByPlaceholder(/email/i), testData.email);
    await userEvent.fill(page.getByPlaceholder(/password/i), testData.password);
    await userEvent.click(page.getByRole('button', { name: /login*/i }));

    await vi.waitFor(() => {
      expect(loginUser).toHaveBeenCalledWith({
        emailAddress: testData.email,
        password: testData.password,
        deviceName: window.navigator.userAgent,
      });
    });

    expect(loginUser).toHaveBeenCalledTimes(1);
    loginUser.mockReset();
  });
});
