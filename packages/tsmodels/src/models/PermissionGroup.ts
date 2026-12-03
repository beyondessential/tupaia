import type {
  PermissionGroupModel as BasePermissionGroupModel,
  PermissionGroupRecord as BasePermissionGroupRecord,
} from '@tupaia/database';
import type { PermissionGroup } from '@tupaia/types';
import type { Model } from './types';

export interface PermissionGroupRecord extends PermissionGroup, BasePermissionGroupRecord {}

export interface PermissionGroupModel
  extends Model<BasePermissionGroupModel, PermissionGroup, PermissionGroupRecord> {}
