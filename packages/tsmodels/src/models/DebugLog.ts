import type {
  DebugLogModel as BaseDebugLogModel,
  DebugLogRecord as BaseDebugLogRecord,
} from '@tupaia/database';
import type { DebugLog } from '@tupaia/types';
import type { Model } from './types';

export interface DebugLogRecord extends DebugLog, BaseDebugLogRecord {}

export interface DebugLogModel extends Model<BaseDebugLogModel, DebugLog, DebugLogRecord> {}
