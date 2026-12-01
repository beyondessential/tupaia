import type {
  DataElementModel as BaseDataElementModel,
  DataElementRecord as BaseDataElementRecord,
} from '@tupaia/database';
import type { DataElement } from '@tupaia/types';
import type { Model } from './types';

export interface DataElementRecord extends DataElement, BaseDataElementRecord {}

export interface DataElementModel
  extends Model<BaseDataElementModel, DataElement, DataElementRecord> {}
