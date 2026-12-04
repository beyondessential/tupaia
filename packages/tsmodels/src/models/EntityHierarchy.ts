import type {
  EntityHierarchyModel as BaseEntityHierarchyModel,
  EntityHierarchyRecord as BaseEntityHierarchyRecord,
} from '@tupaia/database';
import type { EntityHierarchy } from '@tupaia/types';
import type { Model } from './types';

export interface EntityHierarchyRecord extends EntityHierarchy, BaseEntityHierarchyRecord {}

export interface EntityHierarchyModel
  extends Model<BaseEntityHierarchyModel, EntityHierarchy, EntityHierarchyRecord> {}
