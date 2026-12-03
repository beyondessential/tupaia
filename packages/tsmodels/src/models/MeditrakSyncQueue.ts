import type {
  MeditrakSyncQueueModel as BaseMeditrakSyncQueueModel,
  MeditrakSyncQueueRecord as BaseMeditrakSyncQueueRecord,
} from '@tupaia/database';
import type { MeditrakSyncQueue } from '@tupaia/types';
import type { Model } from './types';

export interface MeditrakSyncQueueRecord extends MeditrakSyncQueue, BaseMeditrakSyncQueueRecord {}

export interface MeditrakSyncQueueModel
  extends Model<BaseMeditrakSyncQueueModel, MeditrakSyncQueue, MeditrakSyncQueueRecord> {}
