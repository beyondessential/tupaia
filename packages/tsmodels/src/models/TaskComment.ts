import type {
  TaskCommentRecord as BaseTaskCommentRecord,
  TaskCommentModel as BaseTaskCommentModel,
} from '@tupaia/database';
import type { TaskComment } from '@tupaia/types';
import type { Model } from './types';

export interface TaskCommentRecord extends TaskComment, BaseTaskCommentRecord {}

export interface TaskCommentModel
  extends Model<BaseTaskCommentModel, TaskComment, TaskCommentRecord> {}
