import type {
  ApiClientModel as BaseApiClientModel,
  ApiClientRecord as BaseApiClientRecord,
} from '@tupaia/database';
import type { ApiClient } from '@tupaia/types';
import type { Model } from './types';

export interface ApiClientRecord extends ApiClient, BaseApiClientRecord {}

export interface ApiClientModel extends Model<BaseApiClientModel, ApiClient, ApiClientRecord> {}
