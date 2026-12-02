import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import React, { Ref } from 'react';
import { page, userEvent } from 'vitest/browser';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { renderComponent } from '../../helpers/render';
import { UserQuestion } from '../../../features/Questions';

vi.mock('../../../features/Survey/SurveyContext/SurveyContext.tsx', () => ({
  useSurveyForm: () => ({
    countryCode: 'DL',
  }),
}));

vi.mock('../../../api/queries/useUser', () => {
  return {
    useUser: vi.fn().mockReturnValue({}),
  };
});

const users = [
  {
    name: 'Teddy Bear',
    id: '1',
  },
  {
    name: 'Grizzly Bear',
    id: '2',
  },
  {
    name: 'Panda Bear',
    id: '3',
  },
  {
    name: 'Koala Bear',
    id: '4',
  },
  {
    name: 'Polar Bear',
    id: '5',
  },
];
const worker = setupWorker(http.get('*/v1/users/DL', () => HttpResponse.json(users)));

beforeAll(() => worker.start({ quiet: true, onUnhandledRequest: 'bypass' }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());

const getOptions = () => page.getByRole('option').elements();

describe('User Question', () => {
  const onChange = vi.fn();
  const props = {
    id: 'theId',
    label: 'Who should the task be assigned to?',
    name: 'assignee',
    config: {
      user: {
        permissionGroup: 'Public',
      },
    },
    controllerProps: {
      value: null,
      onChange,
      ref: {
        current: {},
      } as Ref<HTMLInputElement>,
    },
  };

  it('renders the user question component without crashing', async () => {
    await renderComponent(<UserQuestion {...props} />);
  });

  it('renders all the options', async () => {
    await renderComponent(<UserQuestion {...props} />);

    await userEvent.click(page.getByTitle('Open', { exact: true }));

    await expect.poll(() => getOptions().length).toBe(users.length);
    const displayOptions = getOptions();
    displayOptions.forEach((option, index) => {
      const text = users[index].name;
      expect(option.textContent).toContain(text);
    });
  });

  it('Calls the onChange method with the option value', async () => {
    await renderComponent(<UserQuestion {...props} />);

    await userEvent.click(page.getByTitle('Open', { exact: true }));

    await userEvent.click(page.getByRole('option', { name: users[0].name, exact: true }));

    expect(onChange).toHaveBeenCalledWith({
      ...users[0],
      label: users[0].name,
      value: users[0].id,
    });
  });
});
