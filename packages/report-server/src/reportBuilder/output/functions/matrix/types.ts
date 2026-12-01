import type { MatrixEntityCell } from '@tupaia/types';
import type { Row } from '../../../types';

export type MatrixParams = {
  columns: { includeFields: (string | MatrixEntityCell)[]; excludeFields: string[] };
  rows: { rowField: string; categoryField: string | undefined };
};

export type Matrix = {
  columns: {
    key: string;
    title: string;
    entityCode?: string;
  }[];
  rows: Row[];
};
