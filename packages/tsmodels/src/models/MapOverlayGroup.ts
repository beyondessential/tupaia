import type {
  MapOverlayGroupModel as BaseMapOverlayGroupModel,
  MapOverlayGroupRecord as BaseMapOverlayGroupRecord,
} from '@tupaia/database';
import type { MapOverlayGroup } from '@tupaia/types';
import type { Model } from './types';

export interface MapOverlayGroupRecord extends MapOverlayGroup, BaseMapOverlayGroupRecord {}

export interface MapOverlayGroupModel
  extends Model<BaseMapOverlayGroupModel, MapOverlayGroup, MapOverlayGroupRecord> {}
