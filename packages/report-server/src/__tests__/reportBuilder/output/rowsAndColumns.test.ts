import { describe, it, expect } from 'vitest';
import { Aggregator } from '@tupaia/aggregator';
import { ReportServerAggregator } from '../../../aggregator';
import { buildOutput } from '../../../reportBuilder/output';
import { TransformTable } from '../../../reportBuilder/transform';
import { MULTIPLE_TRANSFORMED_DATA } from './output.fixtures';

describe('rowsAndColumns', () => {
  const dataBroker = { context: {} };
  const aggregator = new Aggregator(dataBroker);

  it('returns the rows and columns of the data', async () => {
    const table = TransformTable.fromRows(MULTIPLE_TRANSFORMED_DATA);
    const expectedData = {
      columns: table.getColumns(),
      rows: table.getRows(),
    };
    const config = {
      type: 'rowsAndColumns',
    };
    const reportServerAggregator = new ReportServerAggregator(aggregator);
    const output = buildOutput(config, reportServerAggregator);

    const results = await output(table);
    expect(results).toEqual(expectedData);
  });
});
