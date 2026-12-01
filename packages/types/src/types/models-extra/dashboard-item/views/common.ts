import type { CssColor } from '../../../css';
import type { DashboardItemType } from '../../common';
import type { BaseConfig, ValueType } from '../common';

export type BaseViewConfig = BaseConfig & {
  type: `${DashboardItemType.View}`;
  viewType: string;
  valueType?: ValueType;
  value_metadata?: Record<string, unknown>;
};

export type ColorOption = {
  color: CssColor;
};
