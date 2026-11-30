import { describe, it, expect, vi } from 'vitest';
import { createMockInstance } from '@tupaia/test-utilities';
import { Aggregator } from '@tupaia/aggregator';
import { DhisApi } from '@tupaia/dhis-api';
import { when } from '@tupaia/test-utilities';

import { simpleTableOfEvents } from '../../../../../apiV1/dataBuilders/generic/table/simpleTableOfEvents';

const dataServices = [{ isDataRegional: true }];
const dataBuilderConfig = {
  dataElementCodes: ['WHOSPAR'],
  programCode: 'WSRS',
  dataServices,
};
const query = { organisationUnitCode: 'World' };
const entity = {};

const ANALYTICS = {
  results: [
    {
      dataElement: 'WHOSPAR',
      organisationUnit: 'World',
      period: '20100208',
      value: 8,
    },
    {
      dataElement: 'WHOSPAR',
      organisationUnit: 'World',
      period: '20110208',
      value: 7,
    },
    {
      dataElement: 'WHOSPAR',
      organisationUnit: 'World',
      period: '20120208',
      value: 13,
    },
  ],
  metadata: {
    dataElementCodeToName: { WHOSPAR: 'WHOSPAR' },
  },
};

const fetchAnalytics = vi.fn();
when(fetchAnalytics)
  .calledWith(
    ['WHOSPAR'],
    {
      dataServices,
      entityAggregation: undefined,
      dataSourceEntityFilter: undefined,
      programCodes: ['WSRS'],
    },
    query,
    {
      aggregations: undefined,
      aggregationType: 'FINAL_EACH_YEAR',
      aggregationConfig: {},
      filter: {},
    },
  )
  .mockResolvedValue(ANALYTICS);

const aggregator = createMockInstance(Aggregator, {
  fetchAnalytics,
  aggregationTypes: { FINAL_EACH_YEAR: 'FINAL_EACH_YEAR' },
});
const dhisApi = createMockInstance(DhisApi);

describe('simpleTableOfEvents', () => {
  it('should return expected data', async () => {
    const response = await simpleTableOfEvents(
      { dataBuilderConfig, query, entity },
      aggregator,
      dhisApi,
    );
    expect(response).toStrictEqual({
      data: [
        {
          dataElement: 'WHOSPAR',
          organisationUnit: 'World',
          period: '20100208',
          value: 8,
          name: '2010',
        },
        {
          dataElement: 'WHOSPAR',
          organisationUnit: 'World',
          period: '20110208',
          value: 7,
          name: '2011',
        },
        {
          dataElement: 'WHOSPAR',
          organisationUnit: 'World',
          period: '20120208',
          value: 13,
          name: '2012',
        },
      ],
    });
  });
});
