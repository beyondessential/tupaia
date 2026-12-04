import type {
  DashboardMailingListModel as BaseDashboardMailingListModel,
  DashboardMailingListRecord as BaseDashboardMailingListRecord,
} from '@tupaia/database';
import type { DashboardMailingList } from '@tupaia/types';
import type { Model } from './types';

export interface DashboardMailingListRecord
  extends DashboardMailingList,
    BaseDashboardMailingListRecord {}

export interface DashboardMailingListModel
  extends Model<BaseDashboardMailingListModel, DashboardMailingList, DashboardMailingListRecord> {}
