import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { getElementsWithOwnText, getFieldsWithDisplayValue } from '../helpers/queries';
import { renderSurveyPage } from '../helpers/render';
import { handlers } from '../mocks/handlers';

const worker = setupWorker(
  ...handlers,
  http.get('*/v1/getUser', () =>
    HttpResponse.json({
      name: 'John Smith',
      email: 'john@gmail.com',
      id: '0'.repeat(24),
    }),
  ),
  http.get('*/v1/*', () => HttpResponse.json([])),
);

beforeAll(() => worker.start({ quiet: true, onUnhandledRequest: 'bypass' }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());

const countText = (text: string) => getElementsWithOwnText(text).length;
const countRole = (role: Parameters<typeof page.getByRole>[0]) =>
  page.getByRole(role).elements().length;

describe('Survey', () => {
  it('displays a survey screen', async () => {
    renderSurveyPage('/survey/DL/test/1');
    await expect
      .element(page.getByRole('heading', { level: 1 }))
      .toMatchTextContent('Demo Land Sections 1-3');
    await expect.poll(() => countText('Select Kiribati Archipelago')).toBeGreaterThan(0);
    await userEvent.click(page.getByRole('button', { name: /next*/i }));
    await expect.poll(() => countText('Select Kiribati Council')).toBeGreaterThan(0);
  });

  it('renders only visible questions when visibility criteria is applicable', async () => {
    renderSurveyPage('/survey/DL/test/7');
    // has 1 question to start with
    await expect.poll(() => countRole('radiogroup')).toBe(1);
    expect(countText('Is the facility open?')).toBeGreaterThan(0);

    // after selecting 'permanently closed' option, the next question, 'why is the facility closed?' should appear
    await userEvent.click(page.getByRole('radio', { name: /permanently closed*/i }));
    await expect.poll(() => countRole('radiogroup')).toBe(2);
    await expect.poll(() => countText('Why is the facility closed?')).toBeGreaterThan(0);

    // after selecting 'permanently closed' option, the next question, 'why is the facility closed?' should appear
    await userEvent.click(page.getByRole('radio', { name: /temporarily closed*/i }));
    await expect.poll(() => countRole('radiogroup')).toBe(2);
    await expect.poll(() => countText('Why is the facility closed?')).toBeGreaterThan(0);

    // after selecting 'lack of staff' option, 2 more questions should appear
    await userEvent.click(page.getByRole('radio', { name: /lack of staff*/i }));
    await expect
      .element(page.getByLabelText('How many staff do you have? *', { exact: true }))
      .toBeInTheDocument();
    await expect
      .element(page.getByLabelText('How many staff do you need? *', { exact: true }))
      .toBeInTheDocument();

    // change the answer to 'open' and the other 3 questions should disappear
    await userEvent.click(page.getByRole('radio', { name: /open*/i }));
    await expect.poll(() => countRole('radiogroup')).toBe(1);
  });

  it('updates the sidebar page list based on visible questions on a screen', async () => {
    renderSurveyPage('/survey/DL/test/7');
    // after selecting the 'open' option, the next page, 'does the facility have staff housing?' should appear in the menu and the submit button should be the 'next' button
    await userEvent.click(page.getByRole('radio', { name: /open*/i }));
    await expect.poll(() => countText('Does the facility have staff housing?')).toBeGreaterThan(0);

    await userEvent.click(page.getByRole('radio', { name: /temporarily*/i }));
    await expect.poll(() => countText('Does the facility have staff housing?')).toBe(0);
  });

  it('Updates the condition question answer when the associated question is updated', async () => {
    renderSurveyPage('/survey/DL/test/8');
    const input = page.getByLabelText('Enter a number', { exact: true });
    await userEvent.fill(input, '4');
    await expect.poll(() => getFieldsWithDisplayValue('Result for > 3')).toHaveLength(1);

    await userEvent.fill(input, '2');
    await expect.poll(() => getFieldsWithDisplayValue('Result for < 3')).toHaveLength(1);
  });

  it('Updates the arithmetic question answer when the associated question is updated', async () => {
    renderSurveyPage('/survey/DL/test/8');
    const input = page.getByLabelText('Enter a number', { exact: true });
    await userEvent.fill(input, '4');
    await expect
      .poll(() => getFieldsWithDisplayValue('This is an answer, from (4 + 2): 6'))
      .toHaveLength(1);

    await userEvent.fill(input, '');
    await expect
      .poll(() => getFieldsWithDisplayValue('This is an answer, from (0 + 1): 1'))
      .toHaveLength(1);
  });
});
