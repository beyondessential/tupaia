import type {
  OneTimeLoginModel as BaseOneTimeLoginModel,
  OneTimeLoginRecord as BaseOneTimeLoginRecord,
} from '@tupaia/database';
import type { OneTimeLogin } from '@tupaia/types';
import type { Model } from './types';

export interface OneTimeLoginRecord extends OneTimeLogin, BaseOneTimeLoginRecord {}

export interface OneTimeLoginModel
  extends Model<BaseOneTimeLoginModel, OneTimeLogin, OneTimeLoginRecord> {}
