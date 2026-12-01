import { describe, expect, it } from 'vitest';
import { filterLatest } from '../../../../analytics/aggregateAnalytics/aggregations';

const orgUnitMap = {
  org1: { code: 'parent1', name: 'Parent 1' },
  org2: { code: 'parent2', name: 'Parent 2' },
  org3: { code: 'parent1', name: 'Parent 1' },
};

describe('filterLatest()', () => {
  it('returns an empty array for no analytics', () => {
    expect(filterLatest([], {})).toStrictEqual([]);
  });

  it('keeps the latest analytic per data element and org unit', () => {
    const testAnalytics = [
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200101', value: 1 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200103', value: 3 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200102', value: 2 },
      { dataElement: 'element1', organisationUnit: 'org2', period: '20200101', value: 4 },
      { dataElement: 'element2', organisationUnit: 'org1', period: '20200101', value: 5 },
    ];
    expect(filterLatest(testAnalytics, {})).toStrictEqual([
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200103', value: 3 },
      { dataElement: 'element1', organisationUnit: 'org2', period: '20200101', value: 4 },
      { dataElement: 'element2', organisationUnit: 'org1', period: '20200101', value: 5 },
    ]);
  });

  it('prefers the later analytic when periods are equal', () => {
    const testAnalytics = [
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200101', value: 1 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200101', value: 2 },
    ];
    expect(filterLatest(testAnalytics, {})).toStrictEqual([
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200101', value: 2 },
    ]);
  });

  it('prefers the coarser period type over a later finer one', () => {
    const testAnalytics = [
      { dataElement: 'element1', organisationUnit: 'org1', period: '202001', value: 1 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200215', value: 2 },
    ];
    expect(filterLatest(testAnalytics, {})).toStrictEqual([
      { dataElement: 'element1', organisationUnit: 'org1', period: '202001', value: 1 },
    ]);
  });

  it('groups by mapped org unit and replaces the org unit with its mapped code', () => {
    const testAnalytics = [
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200101', value: 1 },
      { dataElement: 'element1', organisationUnit: 'org2', period: '20200102', value: 2 },
      { dataElement: 'element1', organisationUnit: 'org3', period: '20200103', value: 3 },
      { dataElement: 'element1', organisationUnit: 'org4', period: '20200101', value: 4 },
    ];
    expect(filterLatest(testAnalytics, { orgUnitMap })).toStrictEqual([
      { dataElement: 'element1', organisationUnit: 'parent1', period: '20200103', value: 3 },
      { dataElement: 'element1', organisationUnit: 'parent2', period: '20200102', value: 2 },
      { dataElement: 'element1', organisationUnit: 'org4', period: '20200101', value: 4 },
    ]);
  });

  it('returns an array without holes', () => {
    const testAnalytics = [
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200101', value: 1 },
      { dataElement: 'element2', organisationUnit: 'org1', period: '20200101', value: 2 },
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200102', value: 3 },
    ];
    const result = filterLatest(testAnalytics, {});
    expect(result).toHaveLength(2);
    expect(Object.keys(result)).toStrictEqual(['0', '1']);
  });
});
