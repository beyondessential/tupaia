import type {
  SurveyScreenModel as BaseSurveyScreenModel,
  SurveyScreenRecord as BaseSurveyScreenRecord,
} from '@tupaia/database';
import type { SurveyScreen } from '@tupaia/types';
import type { Model } from './types';

export interface SurveyScreenRecord extends SurveyScreen, BaseSurveyScreenRecord {}

export interface SurveyScreenModel
  extends Model<BaseSurveyScreenModel, SurveyScreen, SurveyScreenRecord> {}
