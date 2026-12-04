import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { act } from 'react-dom/test-utils';
import { generatePath } from 'react-router';

import { useSubmitSurveyResponse } from '../../../api/mutations';
import * as useEntity from '../../../api/queries/useEntity';
import * as useShowCoconutsPigs from '../../../api/queries/useShowCoconutsPigs';
import * as useSurvey from '../../../api/queries/useSurvey';
import * as useUser from '../../../api/queries/useUser';
import { Coconut } from '../../../components';
import { ROUTES } from '../../../constants';
import { successToast } from '../../../utils';
import * as toast from '../../../utils/toast';
import { renderMutation } from '../../helpers/render';

// Spy-mode mocks (the original module, with every export spied on), with some exports overridden
// below. Factories that spread `importOriginal()` would deadlock, as these modules’ imports import
// them back; and the `api/queries` barrel can’t be spied on, being all `export *`s.
vi.mock('../../../api/queries/useUser', { spy: true });
vi.mock('../../../api/queries/useSurvey', { spy: true });
vi.mock('../../../api/queries/useEntity', { spy: true });
vi.mock('../../../api/queries/useShowCoconutsPigs', { spy: true });
vi.mock('../../../utils/toast', { spy: true });

vi.mocked(useUser.useUser).mockReturnValue({} as never);
vi.mocked(useSurvey.useSurvey).mockReturnValue({} as never);
vi.mocked(useEntity.useEntityByCode).mockReturnValue({} as never);
vi.mocked(useShowCoconutsPigs.useShowCoconutsPigs).mockReturnValue({
  showCoconutsPigs: true,
  isLoading: false,
} as never);

vi.mock('../../../features/Survey/SurveyContext/SurveyContext.tsx', () => ({
  useSurveyForm: () => ({
    resetForm: () => 'doReset',
  }),
}));

// Mock out the react-router hooks so that we can check the correct path is navigated to
const mockedUseNavigate = vi.hoisted(() => vi.fn());
vi.mock('react-router', async importOriginal => {
  const actual = await importOriginal<typeof import('react-router')>();
  return {
    ...actual,
    generatePath: vi.fn().mockReturnValue('thePath'),
    useNavigate: vi.fn(() => mockedUseNavigate),
    useParams: vi.fn().mockReturnValue({}),
  };
});

// Mock out the successToast function so that we can check that it is called with the correct arguments
vi.mocked(toast.successToast).mockImplementation(() => {});

const worker = setupWorker(
  http.post('*/v1/submitSurveyResponse', () => HttpResponse.json({ createdEntities: [] })),
);
beforeAll(() => worker.start({ quiet: true, onUnhandledRequest: 'bypass' }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());

describe('useSubmitSurvey', () => {
  it('should call successToast and navigate to the success screen on successful submission of survey', async () => {
    const { result } = renderMutation(useSubmitSurveyResponse);
    act(() => {
      result.current.mutate({
        question1: 'answer1',
        question2: 'answer2',
      });
    });
    await vi.waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(successToast).toHaveBeenCalledWith('Congratulations! You’ve earned a coconut', Coconut);
    expect(mockedUseNavigate).toHaveBeenCalledWith(generatePath(ROUTES.SURVEY_SUCCESS, {}), {
      state: {
        surveyResponse: JSON.stringify({
          createdEntities: [],
        }),
      },
    });
  });
});
