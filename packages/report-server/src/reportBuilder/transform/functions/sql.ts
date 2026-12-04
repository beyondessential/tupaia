import { yup } from '@tupaia/utils';
import alasql from 'alasql';

import { TransformTable } from '../table';
import type { Row } from '../../types';
import type { TransformBuilder } from '.';

type SqlParams = {
  sql: string;
};

export const paramsValidator = yup.object().shape({
  sql: yup.string().required(),
});

const sqlTransform = (table: TransformTable, params: SqlParams) => {
  const { sql } = params;

  // Insert the table
  alasql('DROP TABLE IF EXISTS transform_table');
  alasql('CREATE TABLE transform_table');
  // @ts-ignore Alasql ts is incorrect here
  alasql.tables.transform_table.data = table.getRows();
  const response = alasql(sql) as Row[];
  const columns = new Set<string>();
  response.forEach(row => Object.keys(row).forEach(column => columns.add(column)));

  return new TransformTable(Array.from(columns), response);
};

export const buildSql: TransformBuilder = (params, _context) => {
  const builtSqlParams = paramsValidator.validateSync(params);
  return table => sqlTransform(table, builtSqlParams);
};
