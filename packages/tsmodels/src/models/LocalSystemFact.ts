import type {
  LocalSystemFactModel as BaseLocalSystemFactModel,
  LocalSystemFactRecord as BaseLocalSystemFactRecord,
} from '@tupaia/database';
import type { LocalSystemFact } from '@tupaia/types';
import type { Model } from './types';

export interface LocalSystemFactRecord extends LocalSystemFact, BaseLocalSystemFactRecord {}

export interface LocalSystemFactModel extends Model<BaseLocalSystemFactModel, LocalSystemFact, LocalSystemFactRecord> {}
