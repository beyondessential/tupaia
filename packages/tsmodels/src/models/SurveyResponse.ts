import type {
  SurveyResponseModel as BaseSurveyResponseModel,
  SurveyResponseRecord as BaseSurveyResponseRecord,
} from '@tupaia/database';
import type { SurveyResponse } from '@tupaia/types';
import type { Model } from './types';

export interface SurveyResponseRecord extends SurveyResponse, BaseSurveyResponseRecord {}

export interface SurveyResponseModel
  extends Model<BaseSurveyResponseModel, SurveyResponse, SurveyResponseRecord> {
  approvalStatusTypes: {
    NOT_REQUIRED: string;
    PENDING: string;
    REJECTED: string;
    APPROVED: string;
  };
}
