import type {
  OptionSetModel as BaseOptionSetModel,
  OptionSetRecord as BaseOptionSetRecord,
} from '@tupaia/database';
import type { OptionSet } from '@tupaia/types';
import type { Model } from './types';

export interface OptionSetRecord extends OptionSet, BaseOptionSetRecord {}

export interface OptionSetModel extends Model<BaseOptionSetModel, OptionSet, OptionSetRecord> {}
