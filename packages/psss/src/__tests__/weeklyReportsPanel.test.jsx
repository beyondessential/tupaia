import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import React from 'react';
import { keyBy } from 'es-toolkit/compat';
import { Router, Route } from 'react-router-dom';
import { createMemoryHistory } from 'history';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import confirmedReport from './fixtures/confirmedReport.json';
import unConfirmedReport from './fixtures/unConfirmedReport.json';
import { WeeklyReportsPanelComponent } from '../containers';
import { SYNDROMES } from '../constants';
import { render } from '../utils/test-utils';

// Mock API Requests
const worker = setupWorker(
  http.get('*/weeklyReport/*', () => HttpResponse.json(unConfirmedReport)),
  http.get('*/confirmedWeeklyReport/*', () => HttpResponse.json(confirmedReport)),
);

beforeAll(() => worker.start({ quiet: true, onUnhandledRequest: 'bypass' }));

afterEach(() => worker.resetHandlers());

afterAll(() => worker.stop());

function renderWeeklyReportsPanel() {
  const history = createMemoryHistory({ initialEntries: ['/weekly-reports/TO'] });

  render(
    <Router history={history}>
      <Route path="/weekly-reports/:countryCode">
        <WeeklyReportsPanelComponent
          isOpen
          handleClose={() => console.log('close...')}
          activeWeek="2019W51"
          verifiedStatuses={[]}
        />
      </Route>
    </Router>,
  );

  return { countryReports: page.getByTestId('country-reports') };
}

describe('weekly reports panel', () => {
  const reportsByPeriod = keyBy(unConfirmedReport.data.results, 'period');

  it('renders country syndromes data', async () => {
    const report = reportsByPeriod['2019W51'];
    const { countryReports } = renderWeeklyReportsPanel();

    // Retry until the values appear, rather than reading them once: the panel is fed by two
    // requests, and it renders empty rows until both have responded
    for (const [syndromeKey, syndromeTitle] of Object.entries(SYNDROMES)) {
      const row = countryReports.getByRole('row').filter({ hasText: syndromeTitle });
      await expect.element(row.getByRole('textbox')).toHaveValue(report[syndromeKey].toString());
    }
  });

  it('displays un-verified alerts', async () => {
    const { countryReports } = renderWeeklyReportsPanel();
    await expect
      .element(countryReports.getByRole('button', { name: /click to verify*/i }))
      .toBeInTheDocument();
  });

  it('validates un-verified alerts', async () => {
    renderWeeklyReportsPanel();
    const submitButton = page.getByRole('button', { name: /confirm*/i });
    // `force`: the button is disabled, but the original test clicked it regardless
    await userEvent.click(submitButton, { force: true });
    await expect.poll(() => page.getByText(/please review*/i).elements().length).toBe(1);
    await expect.element(submitButton).toBeDisabled();
  });
});
