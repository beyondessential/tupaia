import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import React, { Ref } from 'react';
import { page, userEvent } from 'vitest/browser';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { renderComponent } from '../../helpers/render';
import { AutocompleteQuestion } from '../../../features/Questions';

vi.mock('../../../features/Survey/SurveyContext/SurveyContext.tsx', () => ({
  useSurveyForm: () => ({
    getAnswerByQuestionId: () => 'theParentQuestionAnswer',
  }),
}));

vi.mock('../../../api/queries/useUser', () => {
  return {
    useUser: vi.fn().mockReturnValue({}),
  };
});

const options = [
  {
    label: 'Blue',
    value: 'blue',
    attributes: {
      parentQuestion: 'theParentQuestionAnswer',
    },
  },
  {
    value: 'green',
  },
  {
    label: 'Red',
    value: 'red',
    attributes: {
      parentQuestion: 'anotherAnswer',
    },
  },
];
const worker = setupWorker(
  http.get('*/v1/optionSets/theOptionSetId/options', () => HttpResponse.json(options)),
);

beforeAll(() => worker.start({ quiet: true, onUnhandledRequest: 'bypass' }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());

const getOptions = () => page.getByRole('option').elements();

describe('Autocomplete Question', () => {
  const onChange = vi.fn();
  const props = {
    id: 'theId',
    label: "What's your favourite colour?",
    name: 'color',
    optionSetId: 'theOptionSetId',
    config: {},
    controllerProps: {
      value: null,
      onChange,
      ref: {
        current: {},
      } as Ref<HTMLInputElement>,
    },
  };

  it('renders the autocomplete question component without crashing', async () => {
    await renderComponent(<AutocompleteQuestion {...props} />);
  });

  it('renders all the options when there is no attribute filtering involved', async () => {
    await renderComponent(<AutocompleteQuestion {...props} />);

    await userEvent.click(page.getByTitle('Open', { exact: true }));

    await expect.poll(() => getOptions().length).toBe(options.length);
    const displayOptions = getOptions();
    displayOptions.forEach((option, index) => {
      const text = options[index].label || options[index].value;
      expect(option.textContent).toContain(text);
    });
  });

  it('renders only the filtered options when there are attribute filters defined', async () => {
    await renderComponent(
      <AutocompleteQuestion
        {...props}
        config={{
          autocomplete: {
            attributes: {
              parentQuestion: {
                questionId: 'theParentQuestionId',
              },
            },
          },
        }}
      />,
    );

    await userEvent.click(page.getByTitle('Open', { exact: true }));

    await expect.poll(() => getOptions().length).toBe(2);
    const displayOptions = getOptions();
    expect(displayOptions[0].textContent).toContain('Blue');
    expect(displayOptions[1].textContent).toContain('green');
  });

  it('renders a "create new" option when createNew is enabled and there is an input value in the search', async () => {
    await renderComponent(
      <AutocompleteQuestion
        {...props}
        config={{
          autocomplete: {
            createNew: true,
          },
        }}
      />,
    );

    await userEvent.type(page.getByRole('textbox'), 'Purple');

    await expect.poll(() => getOptions().length).toBe(1);
    const displayOptions = getOptions();

    expect(displayOptions[0].textContent).toContain('Add “Purple”');
  });

  it('Calls the onChange method with a new option when “Add…” option is selected', async () => {
    await renderComponent(
      <AutocompleteQuestion
        {...props}
        config={{
          autocomplete: {
            createNew: true,
          },
        }}
      />,
    );

    await userEvent.type(page.getByRole('textbox'), 'Purple');

    await userEvent.click(page.getByRole('option', { name: 'Add “Purple”', exact: true }));

    expect(onChange).toHaveBeenCalledWith('Purple');
  });

  it('Calls the onChange method with the option when an existing option is selected', async () => {
    await renderComponent(<AutocompleteQuestion {...props} />);

    await userEvent.click(page.getByTitle('Open', { exact: true }));

    await userEvent.click(page.getByRole('option', { name: options[0].label, exact: true }));

    expect(onChange).toHaveBeenCalledWith(options[0].value);
  });
});
