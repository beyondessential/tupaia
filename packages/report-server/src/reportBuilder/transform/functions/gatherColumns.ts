import { yup } from '@tupaia/utils';
import { TransformTable } from '../table';
import type { Row } from '../../types';
import { getColumnMatcher } from './helpers';
import { gatherColumnsValidator } from './utils';
import type { TransformBuilder } from '.';

type GatherColumnsParams = {
  shouldKeepColumn: (field: string) => boolean;
};

export const paramsValidator = yup.object().shape({
  keep: gatherColumnsValidator,
});

const gatherColumns = (table: TransformTable, params: GatherColumnsParams) => {
  const { shouldKeepColumn } = params;

  const columnNames = table.getColumns();
  const columnsToKeep = columnNames.filter(columnName => shouldKeepColumn(columnName));
  const columnsToGather = columnNames.filter(columnName => !shouldKeepColumn(columnName));
  const newColumnNames = [...columnsToKeep, 'value', 'columnName'];

  const newRowData = table
    .getRows()
    .flatMap(row => {
      const keptData: Row = Object.fromEntries(
        columnsToKeep.map(columnName => [columnName, row[columnName]]),
      );

      return columnsToGather.map(columnName => ({
        ...keptData,
        value: row[columnName],
        columnName,
      }));
    });

  return new TransformTable(newColumnNames, newRowData);
};

const buildParams = (params: unknown): GatherColumnsParams => {
  const validatedParams = paramsValidator.validateSync(params);

  const { keep } = validatedParams;
  const policyColumns = keep || [];

  const columnMatcher = getColumnMatcher(policyColumns);
  const shouldKeepColumn = (column: string) => columnMatcher(column);

  return {
    shouldKeepColumn,
  };
};

export const buildGatherColumns: TransformBuilder = (params, _context) => {
  const builtParams = buildParams(params);
  return table => gatherColumns(table, builtParams);
};
