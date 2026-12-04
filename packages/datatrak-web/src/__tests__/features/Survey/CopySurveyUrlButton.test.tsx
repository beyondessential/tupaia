import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { renderSurveyPage } from '../../helpers/render';
import { handlers } from '../../mocks/handlers';

const worker = setupWorker(
  ...handlers,
  http.get('*/v1/getUser', () =>
    HttpResponse.json({ name: 'John Smith', email: 'john@gmail.com', id: '0'.repeat(24) }),
  ),
);

beforeAll(() => worker.start({ quiet: true, onUnhandledRequest: 'bypass' }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());

const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

describe('Copy Survey URL Button', () => {
  it('copies a survey url from a survey screen', async () => {
    renderSurveyPage('/survey/DL/test/1');

    await expect.element(page.getByRole('heading', { level: 1 })).toBeInTheDocument();

    await userEvent.click(page.getByRole('button', { name: /copy*/i }));

    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/survey\/DL\/test/));
  });

  it('copies a survey url from the review screen', async () => {
    renderSurveyPage('/survey/DL/test/review');

    await expect.element(page.getByRole('heading', { level: 1 })).toBeInTheDocument();

    await userEvent.click(page.getByRole('button', { name: /copy*/i }));

    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/survey\/DL\/test/));
  });
});
