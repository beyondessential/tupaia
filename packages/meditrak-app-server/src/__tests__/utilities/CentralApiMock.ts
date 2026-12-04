import { vi } from 'vitest';
export const upsertSurveyResponsesMock = vi.fn();

export class CentralApiMock {
  public createSurveyResponses(surveyResponses: Record<string, unknown>[]) {
    upsertSurveyResponsesMock(surveyResponses);
  }
}
