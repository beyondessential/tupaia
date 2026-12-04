import type {
  EntityParentChildRelationModel as BaseEntityParentChildRelationModel,
  EntityParentChildRelationRecord as BaseEntityParentChildRelationRecord,
} from '@tupaia/database';
import type { EntityParentChildRelation } from '@tupaia/types';
import type { Model } from './types';

export interface EntityParentChildRelationRecord
  extends EntityParentChildRelation,
    BaseEntityParentChildRelationRecord {}

export interface EntityParentChildRelationModel
  extends Model<
    BaseEntityParentChildRelationModel,
    EntityParentChildRelation,
    EntityParentChildRelationRecord
  > {}
