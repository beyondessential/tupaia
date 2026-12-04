import { describe, it, expect, vi } from 'vitest';
import { createMockInstance } from '@tupaia/test-utils';
import { Aggregator } from '@tupaia/aggregator';
import { DhisApi } from '@tupaia/dhis-api';

import { SumBuilder } from '../../../../../apiV1/dataBuilders/generic/sum/sum';

const AGGREGATE_ANALYTICS = [
  { dataElement: 'AGGR01', value: 1 },
  { dataElement: 'AGGR02', value: 3 },
];
const EVENT_ANALYTICS = [
  { dataElement: 'EVENT01', value: 5 },
  { dataElement: 'EVENT02', value: 8 },
];
const PROGRAM_CODE = 'CD8';

const dataServices = [{ isDataRegional: false }];
const models = {};
const entity = {};
const query = { organisationUnitCode: 'TO' };
const aggregationType = 'FINAL_EACH_MONTH';
const aggregationConfig = {};
const filter = {};

const FETCH_ANALYTICS_ARGS = [
  expect.anything(),
  expect.objectContaining({ dataServices }),
  query,
  { aggregations: undefined, aggregationConfig, aggregationType, filter },
];

const fetchAnalytics = vi.fn((dataElementCodes, { programCodes }) => {
  const getAnalyticsToUse = () => {
    if (programCodes) {
      return programCodes.includes(PROGRAM_CODE) ? EVENT_ANALYTICS : [];
    }
    return AGGREGATE_ANALYTICS;
  };

  const analytics = getAnalyticsToUse();
  const results = analytics.filter(({ dataElement }) => dataElementCodes.includes(dataElement));
  return { results };
});

const aggregator = createMockInstance(Aggregator, { fetchAnalytics });
const dhisApi = createMockInstance(DhisApi);

describe('SumBuilder', () => {
  const getBuilder = ({ config }) =>
    new SumBuilder(models, aggregator, dhisApi, config, query, entity, aggregationType);

  it('should return zero sum for empty results', async () => {
    const config = { dataElementCodes: ['NON_EXISTING_CODE'], dataServices };
    const builder = getBuilder({ config });

    const response = await builder.build();
    expect(response).toStrictEqual({ data: [{ name: 'sum', value: 0 }] });
    expect(fetchAnalytics).toHaveBeenCalledWith(...FETCH_ANALYTICS_ARGS);
  });

  it('should sum all the values for aggregate data elements', async () => {
    const config = { dataElementCodes: ['AGGR01', 'AGGR02'], dataServices };
    const builder = getBuilder({ config });

    const response = await builder.build();
    expect(response).toStrictEqual({ data: [{ name: 'sum', value: 4 }] });
    expect(fetchAnalytics).toHaveBeenCalledWith(...FETCH_ANALYTICS_ARGS);
  });

  it('should sum all the values for event data elements', async () => {
    const config = {
      dataElementCodes: ['EVENT01', 'EVENT02'],
      programCode: PROGRAM_CODE,
      dataServices,
    };
    const builder = getBuilder({ config });

    const response = await builder.build();
    expect(response).toStrictEqual({ data: [{ name: 'sum', value: 13 }] });
    expect(fetchAnalytics).toHaveBeenCalledWith(...FETCH_ANALYTICS_ARGS);
  });
});
