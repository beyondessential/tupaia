import type {
  GeographicalAreaModel as BaseGeographicalAreaModel,
  GeographicalAreaRecord as BaseGeographicalAreaRecord,
} from '@tupaia/database';
import type { GeographicalArea } from '@tupaia/types';
import type { Model } from './types';

export interface GeographicalAreaRecord extends GeographicalArea, BaseGeographicalAreaRecord {}

export interface GeographicalAreaModel
  extends Model<BaseGeographicalAreaModel, GeographicalArea, GeographicalAreaRecord> {}
