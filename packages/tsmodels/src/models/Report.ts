import type { ReportModel as BaseReportModel, ReportRecord as BaseReportRecord } from '@tupaia/database';
import type { Report } from '@tupaia/types';
import type { Model } from './types';

export interface ReportRecord extends Report, BaseReportRecord {}

export interface ReportModel extends Model<BaseReportModel, Report, ReportRecord> {}
