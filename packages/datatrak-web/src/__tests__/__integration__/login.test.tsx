import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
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
    await doLogin();
    worker.use(mockUserRequest({ email: 'john@gmail.com', accessPolicy: [] }));

    await expect
      .element(page.getByRole('heading', { level: 1 }))
      .toMatchTextContent(/Select project/i);
  });

  it('Redirects to landing page', async () => {
    renderPage('/login');
    await expect.element(page.getByRole('heading', { level: 2 })).toMatchTextContent('Log in');

    worker.use(mockUserRequest({ email: 'john@gmail.com', projectId: 'foo', accessPolicy: [] }));
    await doLogin();

    await expect.element(page.getByText(/Select survey/i)).toBeInTheDocument();
  });

  it('Redirects back where it came from', async () => {
    renderPage('/survey');
    await expect.element(page.getByRole('heading', { level: 2 })).toMatchTextContent('Log in');

    worker.use(mockUserRequest({ email: 'john@gmail.com', projectId: 'foo', accessPolicy: [] }));
    await doLogin();

    await expect
      .element(page.getByRole('heading', { level: 1 }))
      .toMatchTextContent(/Select survey/i);
  });
});
