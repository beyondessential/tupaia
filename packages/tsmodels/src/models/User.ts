import type { UserModel as BaseUserModel, UserRecord as BaseUserRecord } from '@tupaia/database';
import type { UserAccount, NullableKeysToOptional } from '@tupaia/types';
import type { Model } from './types';

export interface UserRecord extends UserAccount, BaseUserRecord {
  getData: () => Promise<NullableKeysToOptional<UserAccount>>;
  full_name: string;
}

export interface UserModel extends Model<BaseUserModel, UserAccount, UserRecord> {}
