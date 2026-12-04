import type {
  DataTableModel as BaseDataTableModel,
  DataTableRecord as BaseDataTableRecord,
} from '@tupaia/database';
import type { DataTable } from '@tupaia/types';
import type { Model } from './types';

export interface DataTableRecord extends DataTable, BaseDataTableRecord {}

export interface DataTableModel extends Model<BaseDataTableModel, DataTable, DataTableRecord> {}
