import { HttpResponse, http } from 'msw';
import { setupWorker } from 'msw/browser';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { renderPage } from '../helpers/render';
import { handlers } from '../mocks/handlers';

const doLogin = async () => {
  await userEvent.fill(page.getByLabelText(/Email*/), 'john@gmail.com');
  await userEvent.fill(page.getByLabelText(/Password*/), 'Qwerty1234!@#$');
  await userEvent.click(page.elementLocator(document.querySelector('button[type="submit"]')!));
};

const mockUserRequest = (userData = {}) => {
  return http.get('*/v1/getUser', () => HttpResponse.json(userData));
};

/**
 * Mocks a session for `userData` which begins when the login request is made. Until then, the user
 * is logged out, no matter when (or how often) the app fetches the user.
 */
const mockLoginAs = (userData: Record<string, unknown>) => {
  let isLoggedIn = false;
  worker.use(
    http.post('*/v1/login', () => {
      isLoggedIn = true;
      return HttpResponse.json({ user: {} });
    }),
    http.get('*/v1/getUser', () => HttpResponse.json(isLoggedIn ? userData : {})),
  );
};

const worker = setupWorker(
  ...handlers,
  mockUserRequest(),
  http.post('*/v1/login', () => HttpResponse.json({ user: {} })),
  http.get('*/v1/*', () => HttpResponse.json([])),
);
beforeAll(() => worker.start({ quiet: true, onUnhandledRequest: 'bypass' }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());

describe('Login', () => {
  it('Redirects to project page if user has no preferred project', async () => {
    renderPage('/login');
    await expect.element(page.getByRole('heading', { level: 2 })).toMatchTextContent('Log in');

    mockLoginAs({ email: 'john@gmail.com', accessPolicy: [] });
    await doLogin();

    await expect
      .element(page.getByRole('heading', { level: 1 }))
      .toMatchTextContent(/Select project/i);
  });

  it('Redirects to landing page', async () => {
    renderPage('/login');
    await expect.element(page.getByRole('heading', { level: 2 })).toMatchTextContent('Log in');

    mockLoginAs({ email: 'john@gmail.com', projectId: 'foo', accessPolicy: [] });
    await doLogin();

    await expect.element(page.getByText(/Select survey/i)).toBeInTheDocument();
  });

  it('Redirects back where it came from', async () => {
    renderPage('/survey');
    await expect.element(page.getByRole('heading', { level: 2 })).toMatchTextContent('Log in');

    mockLoginAs({ email: 'john@gmail.com', projectId: 'foo', accessPolicy: [] });
    await doLogin();

    await expect
      .element(page.getByRole('heading', { level: 1 }))
      .toMatchTextContent(/Select survey/i);
  });
});
