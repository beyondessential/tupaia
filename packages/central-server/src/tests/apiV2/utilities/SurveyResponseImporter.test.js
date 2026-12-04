import { describe, it, beforeAll, afterAll, beforeEach, expect, vi } from 'vitest';
import { flatten } from 'es-toolkit/compat';

import {
  createModelsStub as baseCreateModelsStub,
  generateId,
  SurveyResponseModel,
} from '@tupaia/database';
import { SurveyResponseImporter } from '../../../apiV2/utilities';

const ENTITY_IDS = {
  1989: generateId(),
  1993: generateId(),
  September: generateId(),
  April: generateId(),
};
const SURVEY1 = { id: generateId(), name: 'Year of birth' };
const SURVEY2 = { id: generateId(), name: 'Month of birth' };
const SHEET1 = SURVEY1.name;
const SHEET2 = SURVEY2.name;
const ROWS_BY_SURVEY = {
  [SHEET1]: [
    { entityId: ENTITY_IDS['1989'], year: '1989' },
    { entityId: ENTITY_IDS['1993'], year: '1993' },
  ],
  [SHEET2]: [
    { entityId: ENTITY_IDS.September, month: 'September' },
    { entityId: ENTITY_IDS.April, month: 'April' },
  ],
};
const RESULTS_BY_SURVEY_ID = {
  [SURVEY1.id]: [
    { surveyResponseId: generateId(), answerIds: [generateId()] },
    { surveyResponseId: generateId(), answerIds: [generateId()] },
  ],
  [SURVEY2.id]: [
    { surveyResponseId: generateId(), answerIds: [generateId()] },
    { surveyResponseId: generateId(), answerIds: [generateId()] },
  ],
};
const ALL_RESULTS = flatten(Object.values(RESULTS_BY_SURVEY_ID));
const TIMESTAMP = 1570000000;
const USER_ID = 'userId';

const createModelsStub = () => {
  return baseCreateModelsStub({
    survey: {
      records: [SURVEY1, SURVEY2],
    },
  });
};

const createResponseExtractors = () => {
  const responseExtractor = row => {
    const { entityId, ...answers } = row;
    return { entityId, answers };
  };

  return { [SHEET1]: responseExtractor, [SHEET2]: responseExtractor };
};

describe('SurveyResponseImporter', () => {
  describe('import()', () => {
    let modelsStub;
    let extractors;
    let importer;

    beforeAll(() => {
      vi.useFakeTimers({ now: TIMESTAMP, toFake: ['Date'] });
      vi.spyOn(SurveyResponseModel, 'upsertEntitiesAndOptions').mockImplementation(
        (models, responses) => {},
      );
      vi.spyOn(SurveyResponseModel, 'validateSurveyResponses').mockImplementation(
        (models, responses) => {},
      );
      vi.spyOn(SurveyResponseModel, 'saveResponsesToDatabase').mockImplementation(
        (models, userId, responses) => RESULTS_BY_SURVEY_ID[responses[0].survey_id],
      );

      modelsStub = createModelsStub();
      extractors = createResponseExtractors();
      importer = new SurveyResponseImporter(modelsStub, extractors);
    });

    beforeEach(() => {
      SurveyResponseModel.saveResponsesToDatabase.mockClear();
    });

    afterAll(() => {
      SurveyResponseModel.upsertEntitiesAndOptions.mockRestore();
      SurveyResponseModel.validateSurveyResponses.mockRestore();
      SurveyResponseModel.saveResponsesToDatabase.mockRestore();
      vi.useRealTimers();
    });

    it('should use the provided user id for the survey submissions', async () => {
      await importer.import(ROWS_BY_SURVEY, USER_ID);
      expect(SurveyResponseModel.saveResponsesToDatabase).to.have.been.calledWith(
        expect.anything(),
        USER_ID,
        expect.anything(),
        expect.anything(),
      );
    });

    it('should use the provided response data as survey responses', async () => {
      await importer.import(ROWS_BY_SURVEY, USER_ID);

      expect(SurveyResponseModel.saveResponsesToDatabase).to.have.been.calledTwice;
      expect(SurveyResponseModel.saveResponsesToDatabase).to.have.been.calledWith(
        expect.anything(),
        expect.anything(),
        [
          {
            entity_id: ENTITY_IDS['1989'],
            survey_id: SURVEY1.id,
            timestamp: TIMESTAMP,
            answers: { year: '1989' },
          },
          {
            entity_id: ENTITY_IDS['1993'],
            survey_id: SURVEY1.id,
            timestamp: TIMESTAMP,
            answers: { year: '1993' },
          },
        ],
        expect.anything(),
      );
      expect(SurveyResponseModel.saveResponsesToDatabase).to.have.been.calledWith(
        expect.anything(),
        expect.anything(),
        [
          {
            entity_id: ENTITY_IDS.September,
            survey_id: SURVEY2.id,
            timestamp: TIMESTAMP,
            answers: { month: 'September' },
          },
          {
            entity_id: ENTITY_IDS.April,
            survey_id: SURVEY2.id,
            timestamp: TIMESTAMP,
            answers: { month: 'April' },
          },
        ],
        expect.anything(),
      );
    });

    it('should return the resulting response ids and answers', () =>
      expect(importer.import(ROWS_BY_SURVEY, USER_ID)).resolves.to.have.members(ALL_RESULTS));
  });
});
