import type {
  ExternalDatabaseConnectionModel as BaseExternalDatabaseConnectionModel,
  ExternalDatabaseConnectionRecord as BaseExternalDatabaseConnectionRecord,
} from '@tupaia/database';
import type { ExternalDatabaseConnection } from '@tupaia/types';
import type { Model } from './types';

export interface ExternalDatabaseConnectionRecord
  extends ExternalDatabaseConnection,
    BaseExternalDatabaseConnectionRecord {}

export interface ExternalDatabaseConnectionModel
  extends Model<
    BaseExternalDatabaseConnectionModel,
    ExternalDatabaseConnection,
    ExternalDatabaseConnectionRecord
  > {}
