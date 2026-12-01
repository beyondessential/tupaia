import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';

import { page } from 'vitest/browser';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import React, { Ref } from 'react';
import { useFormContext } from 'react-hook-form';

import { EntityTypeEnum } from '@tupaia/types';
// Load the app as it loads itself, before the module under test: entering its import cycles from
// `features/Questions` fails
import { renderComponent } from '../../helpers/render';
import { EntityQuestion } from '../../../features/Questions';
import { spyOnMockRequest } from '../../helpers/spyOnMockRequest';

vi.mock('../../../features/Survey/SurveyContext/SurveyContext.tsx', () => ({
  useSurveyForm: () => ({
    getAnswerByQuestionId: () => 'blue',
    surveyProjectCode: 'explore',
    countryCode: 'DL',
    formData: {
      theParentQuestionId: 'blue',
      theCodeQuestionId: 'blue',
    },
  }),
}));

// Spy mode rather than an async factory: one would pause loading modules that import it, changing
// the order the app’s import cycles load in, which breaks them
vi.mock('react-hook-form', { spy: true });
vi.mocked(useFormContext).mockReturnValue({ errors: {} } as never);

const entitiesData = [
  {
    id: '5d3f8844bf6b4031bfff591b',
    parentName: 'Demo Land',
    code: 'DL_South West',
    name: 'South West',
    type: 'district',
    attributes: {
      color: 'green',
    },
  },
  {
    id: '5d3f8844df283d31bfd08fc3',
    parentName: 'Demo Land',
    code: 'DL_North',
    name: 'North',
    type: 'district',
    attributes: {
      color: 'blue',
    },
  },
  {
    id: '5d3f88448ec12f31bf9c694e',
    parentName: 'Demo Land',
    code: 'DL_South East',
    name: 'South East',
    type: 'district',
    attributes: {
      color: 'blue',
    },
  },
].sort(
  // EntityDescendantsRoute returns entities in this order
  (a, b) => a.name.localeCompare(b.name),
);

const userData = { project: { code: 'explore' }, country: { code: 'DL' } };

const worker = setupWorker(
  http.get('*/v1/entityDescendants', () => HttpResponse.json(entitiesData)),
  http.get('*/v1/getUser', () => HttpResponse.json(userData)),
);

beforeAll(() => worker.start({ quiet: true, onUnhandledRequest: 'bypass' }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());

const getOptions = () => page.getByRole('button').elements();

describe('Entity Question', () => {
  const onChange = vi.fn();
  const props = {
    id: 'theId',
    label: 'Select an entity',
    name: 'entity',
    config: {},
    controllerProps: {
      value: null,
      onChange,
      ref: {
        current: {},
      } as Ref<HTMLInputElement>,
    },
  };

  it('renders the Entity Question component without crashing', async () => {
    await renderComponent(<EntityQuestion {...props} />);
  });

  it('renders all the options when there is no config', async () => {
    await renderComponent(<EntityQuestion {...props} />);

    await expect.poll(() => getOptions().length).toBe(entitiesData.length);

    getOptions().forEach((option, index) => {
      const { name, parentName } = entitiesData[index];
      expect(option.textContent).toContain(name);
      expect(option.textContent).toContain(parentName);
    });
  });

  it('correctly constructs the request filter for the entities request', async () => {
    const entitiesRequest = spyOnMockRequest(worker, 'GET', '*entityDescendants');

    await renderComponent(
      <EntityQuestion
        {...props}
        config={{
          entity: {
            filter: {
              type: EntityTypeEnum.facility,
              parentId: {
                questionId: 'theParentQuestionId',
              },
              attributes: {
                code: {
                  questionId: 'theCodeQuestionId',
                },
              },
            },
          },
        }}
      />,
    );

    const request = await entitiesRequest;
    const queryParams = new URL(request.url).searchParams;
    expect(queryParams.get('filter[type]')).toBe('facility');
    expect(queryParams.get('filter[countryCode]')).toBe('DL');
    expect(queryParams.get('filter[projectCode]')).toBe('explore');
    expect(queryParams.get('filter[parentId]')).toBe('blue');
    expect(queryParams.get('filter[attributes->>code]')).toBe('blue');
  });

  it('Does not crash if there is legacy config ', async () => {
    await renderComponent(
      <EntityQuestion
        {...props}
        config={{
          entity: {
            parentId: {
              questionId: 'abc',
            },
            grandparentId: {
              questionId: 'abc',
            },
            type: ['facility', 'village'],
            attributes: {
              type: {
                questionId: 'abc',
              },
            },
            code: {
              questionId: 'abc',
            },
            name: {
              questionId: 'abc',
            },
          },
        }}
      />,
    );

    await expect.poll(() => getOptions().length).toBe(entitiesData.length);
  });
});
