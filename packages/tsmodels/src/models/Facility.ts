import type {
  FacilityModel as BaseFacilityModel,
  FacilityRecord as BaseFacilityRecord,
} from '@tupaia/database';
import type { Clinic } from '@tupaia/types';
import type { Model } from './types';

export interface FacilityRecord extends Clinic, BaseFacilityRecord {}

export interface FacilityModel extends Model<BaseFacilityModel, Clinic, FacilityRecord> {}
