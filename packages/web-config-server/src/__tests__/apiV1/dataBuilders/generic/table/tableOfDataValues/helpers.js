import { expect } from 'vitest';
import { createMockInstance } from '@tupaia/test-utils';
import { Aggregator } from '@tupaia/aggregator';
import { DhisApi } from '@tupaia/dhis-api';
import { pickBy } from 'es-toolkit/compat';

import { DATA_ELEMENTS, ORG_UNITS } from './tableOfDataValues.fixtures';

const query = { organisationUnitCode: 'TO' };
const dataServices = [{ isDataRegional: false }];
const period = {
  requested: '202001;202002;202003;202004',
  earliestAvailable: '20200105',
  latestAvailable: '20200406',
};

const FETCH_ANALYTICS_ARGS = [
  expect.anything(),
  expect.objectContaining({ dataServices }),
  expect.objectContaining(query),
  expect.anything(),
];

const FETCH_DATA_ELEMENTS_ARGS = [
  expect.anything(),
  expect.objectContaining({
    organisationUnitCode: query.organisationUnitCode,
    dataServices,
    includeOptions: true,
  }),
];

const createAggregatorStub = dataValues =>
  createMockInstance(Aggregator, {
    aggregationTypes: {
      SUM_MOST_RECENT_PER_FACILITY: 'SUM_MOST_RECENT_PER_FACILITY',
    },
    fetchAnalytics: dataElementCodes => ({
      results: Object.values(dataValues).filter(({ dataElement }) =>
        dataElementCodes.includes(dataElement),
      ),
      period,
    }),
    fetchDataElements: codes => pickBy(DATA_ELEMENTS, ({ code }) => codes.includes(code)),
  });

const dhisApi = createMockInstance(DhisApi);

const models = {
  entity: {
    find: ({ code: codes }) => ORG_UNITS.filter(({ code }) => codes.includes(code)),
  },
};

export const createAssertTableResults = (table, availableDataValues) => {
  const aggregator = createAggregatorStub(availableDataValues);

  return async (tableConfig, expectedResults) => {
    const dataBuilderConfig = { ...tableConfig, dataServices };
    const results = await table({ models, dataBuilderConfig, query }, aggregator, dhisApi);
    expect(aggregator.fetchAnalytics).toHaveBeenCalledWith(...FETCH_ANALYTICS_ARGS);
    expect(aggregator.fetchDataElements).toHaveBeenCalledWith(...FETCH_DATA_ELEMENTS_ARGS);
    return expect(results).toStrictEqual({ period, ...expectedResults });
  };
};

export const createAssertErrorIsThrown = (table, availableDataValues) => {
  const aggregator = createAggregatorStub(availableDataValues);

  return async (tableConfig, expectedError) => {
    const dataBuilderConfig = { ...tableConfig, dataServices };
    return expect(table({ models, dataBuilderConfig, query }, aggregator, dhisApi)).rejects.toThrow(
      expectedError,
    );
  };
};
