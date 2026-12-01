import type {
  SurveyGroupModel as BaseSurveyGroupModel,
  SurveyGroupRecord as BaseSurveyGroupRecord,
} from '@tupaia/database';
import type { SurveyGroup } from '@tupaia/types';
import type { Model } from './types';

export interface SurveyGroupRecord extends SurveyGroup, BaseSurveyGroupRecord {}

export interface SurveyGroupModel
  extends Model<BaseSurveyGroupModel, SurveyGroup, SurveyGroupRecord> {}
