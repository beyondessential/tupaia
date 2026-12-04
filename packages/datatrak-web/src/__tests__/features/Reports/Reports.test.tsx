import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import React from 'react';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import downloadjs from 'downloadjs';
import { getElementsWithOwnText } from '../../helpers/queries';
import { renderComponent } from '../../helpers/render';
import { Reports } from '../../../features/Reports';

// A CommonJS module, so its factory returns its `module.exports`
vi.mock('downloadjs', () => ({ __esModule: true, default: vi.fn() }));

const countriesData = [
  {
    id: '5d3f8844bf6b4031bfff591b',
    code: 'DL',
    name: 'Demo Land',
    type: 'country',
  },
  {
    id: '5d3f8844bf6b4031bfff591b',
    code: 'FJ',
    name: 'Fiji',
    type: 'country',
  },
];

const surveysData = [
  {
    id: '5d3f8844bf6b4031bfff591b',
    code: 'BCD_DL',
    name: 'Basic clinic data - Demo Land',
  },
  {
    id: '5d3f8844bf6b4031bfff591b',
    code: 'BCD_CK',
    name: 'Basic clinic data - Cook Islands',
  },
];

const userData = {
  project: { code: 'explore' },
  country: { code: 'DL' },
  hasAdminPanelAccess: true,
};

const worker = setupWorker(
  http.get('*/v1/entities', () => HttpResponse.json(countriesData)),
  http.get('*/v1/getUser', () => HttpResponse.json(userData)),
  http.get('*/v1/surveys', () => HttpResponse.json(surveysData)),
);

beforeAll(() => worker.start({ quiet: true, onUnhandledRequest: 'bypass' }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());

const DATE_ERROR = 'Start date must be before end date';
const EMAIL_TIMEOUT_MESSAGE =
  'This export is taking a while, and will continue in the background. You will be emailed when the export process completes.';

const countText = (text: string) => getElementsWithOwnText(text).length;

const exportButton = () => page.getByRole('button', { name: 'Export', exact: true });

// Dates are typed in the date picker’s format for the en-US locale (MM/dd/yyyy)
const fillInRequiredFields = async () => {
  await userEvent.click(page.getByPlaceholder('Select survey…', { exact: true }));
  await userEvent.click(page.getByText('Basic clinic data - Demo Land', { exact: true }));
  await userEvent.click(page.getByLabelText('Country', { exact: true }));
  await userEvent.click(page.getByPlaceholder('Select country...', { exact: true }));
  await userEvent.click(page.elementLocator(getElementsWithOwnText('Demo Land')[0]));
};

describe('Reports', () => {
  it('renders the Reports component without crashing', async () => {
    await renderComponent(<Reports />);
  });

  it('renders the surveys input', async () => {
    await renderComponent(<Reports />);
    await expect
      .element(page.getByPlaceholder('Select survey…', { exact: true }))
      .toBeInTheDocument();
  });

  it('renders the entity level radio options', async () => {
    await renderComponent(<Reports />);
    await expect.poll(() => page.getByRole('radio').elements()).toHaveLength(2);
    await expect.element(page.getByRole('radio').nth(0)).toHaveAttribute('value', 'country');
    await expect.element(page.getByRole('radio').nth(1)).toHaveAttribute('value', 'entity');
  });

  it('renders the country autocomplete input if entity level is country', async () => {
    await renderComponent(<Reports />);
    await userEvent.click(page.getByRole('radio').nth(0));
    await expect
      .element(page.getByPlaceholder('Select country...', { exact: true }))
      .toBeInTheDocument();
    await expect
      .element(page.getByPlaceholder('Select entities...', { exact: true }))
      .not.toBeInTheDocument();
  });

  it('renders the entity autocomplete input if entity level is entity', async () => {
    await renderComponent(<Reports />);
    await userEvent.click(page.getByRole('radio').nth(1));
    await expect
      .element(page.getByPlaceholder('Select entities...', { exact: true }))
      .toBeInTheDocument();
    await expect
      .element(page.getByPlaceholder('Select country...', { exact: true }))
      .not.toBeInTheDocument();
  });

  it('renders the start date input', async () => {
    await renderComponent(<Reports />);
    await expect.element(page.getByLabelText('Start date', { exact: true })).toBeInTheDocument();
  });

  it('renders the end date input', async () => {
    await renderComponent(<Reports />);
    await expect.element(page.getByLabelText('End date', { exact: true })).toBeInTheDocument();
  });

  it('Does not show an error message when form is submitted with startDate that is before endDate', async () => {
    await renderComponent(<Reports />);

    await userEvent.type(page.getByLabelText('Start date', { exact: true }), '01/01/2021');
    await userEvent.type(page.getByLabelText('End date', { exact: true }), '01/01/2022');
    await userEvent.click(exportButton());
    await expect.poll(() => countText(DATE_ERROR)).toBe(0);
  });

  it('Does not show an error message when form is submitted with startDate and not an endDate', async () => {
    await renderComponent(<Reports />);

    await userEvent.type(page.getByLabelText('Start date', { exact: true }), '01/01/2021');
    await userEvent.click(exportButton());
    await expect.poll(() => countText(DATE_ERROR)).toBe(0);
  });

  it('Does not show an error message when form is submitted with endDate and not a startDate', async () => {
    await renderComponent(<Reports />);

    await userEvent.type(page.getByLabelText('End date', { exact: true }), '01/01/2021');
    await userEvent.click(exportButton());
    await expect.poll(() => countText(DATE_ERROR)).toBe(0);
  });

  it('Shows an error message when form is submitted with startDate that is after endDate', async () => {
    await renderComponent(<Reports />);

    await userEvent.type(page.getByLabelText('Start date', { exact: true }), '01/01/2021');
    await userEvent.type(page.getByLabelText('End date', { exact: true }), '01/01/2020');
    await userEvent.click(exportButton());
    await expect.poll(() => countText(DATE_ERROR)).toBeGreaterThan(0);
  });

  it('Shows an error message when form is submitted without required fields filled in', async () => {
    await renderComponent(<Reports />);

    await userEvent.click(exportButton());
    await expect.poll(() => countText('Required')).toBe(2);
  });

  it('Shows a message when the email timeout is hit in the request', async () => {
    worker.use(
      http.get('*/v1/export/surveyResponses', () =>
        // mock the response from the server to be a json object with the key emailTimeoutHit
        HttpResponse.json({ emailTimeoutHit: true }, { status: 202 }),
      ),
    );
    await renderComponent(<Reports />);
    await fillInRequiredFields();

    await userEvent.click(exportButton());
    await expect.poll(() => countText(EMAIL_TIMEOUT_MESSAGE)).toBeGreaterThan(0);
  });

  it('Downloads the file when the response is a blob', async () => {
    const file = new Blob(['test'], { type: 'text/csv' });
    worker.use(
      http.get(
        '*/v1/export/surveyResponses',
        () =>
          new HttpResponse(file, {
            status: 202,
            headers: {
              'Content-Type': 'text/csv',
              'Content-Disposition': 'attachment; filename="surveyResponses.csv"',
            },
          }),
      ),
    );
    await renderComponent(<Reports />);
    await fillInRequiredFields();

    await userEvent.click(exportButton());
    expect(countText(EMAIL_TIMEOUT_MESSAGE)).toBe(0);

    await vi.waitFor(() =>
      expect(downloadjs).toHaveBeenCalledWith(file, 'surveyResponses.csv', 'text/csv'),
    );
  });

  it('Does not attempt to download the file if an error is caught', async () => {
    worker.use(
      http.get('*/v1/export/surveyResponses', () =>
        HttpResponse.json({ error: 'Something went wrong' }, { status: 500 }),
      ),
    );
    await renderComponent(<Reports />);
    await fillInRequiredFields();

    await userEvent.click(exportButton());
    await vi.waitFor(() => {
      expect(countText(EMAIL_TIMEOUT_MESSAGE)).toBe(0);

      expect(downloadjs).not.toHaveBeenCalled();
    });
  });
});
