import { describe, expect, it } from 'vitest';
import { PERIOD_TYPES } from '@tupaia/tsutils';
import { getSumValuePerPeriod } from '../../../../analytics/aggregateAnalytics/aggregations';

const { MONTH, YEAR } = PERIOD_TYPES;

describe('getSumValuePerPeriod()', () => {
  it('returns an empty array for no analytics', () => {
    expect(getSumValuePerPeriod([], {}, MONTH)).toStrictEqual([]);
  });

  it('sums values per converted period, data element and org unit', () => {
    const testAnalytics = [
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200101', value: 1 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200115', value: 2 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200201', value: 4 },
      { dataElement: 'element1', organisationUnit: 'org2', period: '20200110', value: 8 },
      { dataElement: 'element2', organisationUnit: 'org1', period: '20200120', value: 16 },
    ];
    expect(getSumValuePerPeriod(testAnalytics, {}, MONTH)).to.have.deep.members([
      { dataElement: 'element1', organisationUnit: 'org1', period: '202001', value: 3 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '202002', value: 4 },
      { dataElement: 'element1', organisationUnit: 'org2', period: '202001', value: 8 },
      { dataElement: 'element2', organisationUnit: 'org1', period: '202001', value: 16 },
    ]);
  });

  it('converts periods to the aggregation period type', () => {
    const testAnalytics = [
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200101', value: 1 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '20201231', value: 2 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '20210601', value: 4 },
    ];
    expect(getSumValuePerPeriod(testAnalytics, {}, YEAR)).to.have.deep.members([
      { dataElement: 'element1', organisationUnit: 'org1', period: '2020', value: 3 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '2021', value: 4 },
    ]);
  });

  it('keeps the extra fields of the first analytic in each group', () => {
    const testAnalytics = [
      {
        dataElement: 'element1',
        organisationUnit: 'org1',
        period: '20200101',
        value: 1,
        extra: 'first',
      },
      {
        dataElement: 'element1',
        organisationUnit: 'org1',
        period: '20200102',
        value: 2,
        extra: 'second',
      },
    ];
    expect(getSumValuePerPeriod(testAnalytics, {}, MONTH)).toStrictEqual([
      {
        dataElement: 'element1',
        organisationUnit: 'org1',
        period: '202001',
        value: 3,
        extra: 'first',
      },
    ]);
  });

  it('does not mutate the input analytics', () => {
    const testAnalytics = [
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200101', value: 1 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200102', value: 2 },
    ];
    const snapshot = testAnalytics.map(analytic => ({ ...analytic }));
    getSumValuePerPeriod(testAnalytics, {}, MONTH);
    expect(testAnalytics).toStrictEqual(snapshot);
  });
});
