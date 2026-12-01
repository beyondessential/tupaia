import type { SurveyModel as BaseSurveyModel, SurveyRecord as BaseSurveyRecord } from '@tupaia/database';
import type { Survey } from '@tupaia/types';
import type { Model } from './types';

export interface SurveyRecord extends Survey, BaseSurveyRecord {}

export interface SurveyModel extends Model<BaseSurveyModel, Survey, SurveyRecord> {}
