import { createMockInstance } from '@tupaia/test-utilities';
import { Aggregator } from '@tupaia/aggregator';
import type { Analytic } from '../../types';

export const createAggregator = (analyticFixtures: Analytic[] = []): Aggregator => {
  const fetchAnalytics = async (codes: string[]) => {
    const results = analyticFixtures.filter(({ dataElement }) => codes.includes(dataElement));
    return { results };
  };

  return createMockInstance(Aggregator, { fetchAnalytics });
};
