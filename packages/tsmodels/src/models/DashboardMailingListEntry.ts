import type {
  DashboardMailingListEntryModel as BaseDashboardMailingListEntryModel,
  DashboardMailingListEntryRecord as BaseDashboardMailingListEntryRecord,
} from '@tupaia/database';
import type { DashboardMailingListEntry } from '@tupaia/types';
import type { Model } from './types';

export interface DashboardMailingListEntryRecord
  extends DashboardMailingListEntry,
    BaseDashboardMailingListEntryRecord {}

export interface DashboardMailingListEntryModel
  extends Model<
    BaseDashboardMailingListEntryModel,
    DashboardMailingListEntry,
    DashboardMailingListEntryRecord
  > {}
