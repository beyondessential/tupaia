import type { OptionModel as BaseOptionModel, OptionRecord as BaseOptionRecord } from '@tupaia/database';
import type { Option } from '@tupaia/types';
import type { Model } from './types';

export interface OptionRecord extends Option, BaseOptionRecord {}

export interface OptionModel extends Model<BaseOptionModel, Option, OptionRecord> {}
