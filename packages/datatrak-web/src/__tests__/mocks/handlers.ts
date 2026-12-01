import { http, HttpResponse } from 'msw';
import survey from './mockData/survey.json';

export const handlers = [http.get('*/v1/surveys/test', () => HttpResponse.json(survey))];
