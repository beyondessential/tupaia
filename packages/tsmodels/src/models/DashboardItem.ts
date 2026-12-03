import type {
  DashboardItemModel as BaseDashboardItemModel,
  DashboardItemRecord as BaseDashboardItemRecord,
} from '@tupaia/database';
import type { DashboardItem } from '@tupaia/types';
import type { Model } from './types';

export interface DashboardItemRecord extends DashboardItem, BaseDashboardItemRecord {}

export interface DashboardItemModel
  extends Model<BaseDashboardItemModel, DashboardItem, DashboardItemRecord> {}
