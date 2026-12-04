import { describe, expect, it } from 'vitest';
import { sumEachDataElement } from '../../../../analytics/aggregateAnalytics/aggregations';

describe('sumEachDataElement()', () => {
  it('returns an empty array for no analytics', () => {
    expect(sumEachDataElement([])).toStrictEqual([]);
  });

  it('sums values per data element across org units and periods', () => {
    const testAnalytics = [
      { dataElement: 'element1', organisationUnit: 'org1', period: '20200101', value: 1 },
      { dataElement: 'element1', organisationUnit: 'org2', period: '20200102', value: 2 },
      { dataElement: 'element2', organisationUnit: 'org1', period: '20200101', value: 10 },
      { dataElement: 'element1', organisationUnit: 'org3', period: '20200103', value: 3 },
    ];
    expect(sumEachDataElement(testAnalytics)).to.have.deep.members([
      { dataElement: 'element1', value: 6 },
      { dataElement: 'element2', value: 10 },
    ]);
  });

  it('keeps a single text value as is', () => {
    const testAnalytics = [{ dataElement: 'element1', value: 'Yes' }];
    expect(sumEachDataElement(testAnalytics)).toStrictEqual([
      { dataElement: 'element1', value: 'Yes' },
    ]);
  });

  it('sums data elements whose codes match Object.prototype property names', () => {
    const testAnalytics = [
      { dataElement: 'constructor', value: 1 },
      { dataElement: 'constructor', value: 2 },
      { dataElement: 'toString', value: 3 },
      { dataElement: '__proto__', value: 4 },
      { dataElement: '__proto__', value: 5 },
    ];
    expect(sumEachDataElement(testAnalytics)).to.have.deep.members([
      { dataElement: 'constructor', value: 3 },
      { dataElement: 'toString', value: 3 },
      { dataElement: '__proto__', value: 9 },
    ]);
  });
});
