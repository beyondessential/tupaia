import type {
  CountryModel as BaseCountryModel,
  CountryRecord as BaseCountryRecord,
} from '@tupaia/database';
import type { Country } from '@tupaia/types';
import type { Model } from './types';

export interface CountryRecord extends Country, BaseCountryRecord {}

export interface CountryModel extends Model<BaseCountryModel, Country, CountryRecord> {}
