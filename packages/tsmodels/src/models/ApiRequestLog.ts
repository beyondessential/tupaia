import type {
  ApiRequestLogModel as BaseApiRequestLogModel,
  ApiRequestLogRecord as BaseApiRequestLogRecord,
} from '@tupaia/database';
import type { ApiRequestLog } from '@tupaia/types';
import type { Model } from './types';

export interface ApiRequestLogRecord extends ApiRequestLog, BaseApiRequestLogRecord {}

export interface ApiRequestLogModel
  extends Model<BaseApiRequestLogModel, ApiRequestLog, ApiRequestLogRecord> {}
