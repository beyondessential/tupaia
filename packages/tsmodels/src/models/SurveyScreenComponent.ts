import type {
  SurveyScreenComponentModel as BaseSurveyScreenComponentModel,
  SurveyScreenComponentRecord as BaseSurveyScreenComponentRecord,
} from '@tupaia/database';
import type { SurveyScreenComponent } from '@tupaia/types';
import type { Model } from './types';

export interface SurveyScreenComponentRecord
  extends SurveyScreenComponent,
    BaseSurveyScreenComponentRecord {}

export interface SurveyScreenComponentModel
  extends Model<
    BaseSurveyScreenComponentModel,
    SurveyScreenComponent,
    SurveyScreenComponentRecord
  > {}
