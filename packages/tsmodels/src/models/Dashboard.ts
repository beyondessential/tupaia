import type {
  DashboardModel as BaseDashboardModel,
  DashboardRecord as BaseDashboardRecord,
} from '@tupaia/database';
import type { Dashboard } from '@tupaia/types';
import type { Model } from './types';

export interface DashboardRecord extends Dashboard, BaseDashboardRecord {}

export interface DashboardModel extends Model<BaseDashboardModel, Dashboard, DashboardRecord> {}
