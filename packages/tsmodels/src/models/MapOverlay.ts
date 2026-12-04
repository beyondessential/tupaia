import type {
  MapOverlayModel as BaseMapOverlayModel,
  MapOverlayRecord as BaseMapOverlayRecord,
} from '@tupaia/database';
import type { MapOverlay } from '@tupaia/types';
import type { Model } from './types';

export interface MapOverlayRecord extends MapOverlay, BaseMapOverlayRecord {}

export interface MapOverlayModel extends Model<BaseMapOverlayModel, MapOverlay, MapOverlayRecord> {}
